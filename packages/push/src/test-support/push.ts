import { Cause, Config, ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import * as TestConsole from "effect/testing/TestConsole";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { collectRepositoryModels, RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { failureText } from "@shivaedev/test-kits/jobs/testingIdle.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ApnsHosts } from "#server/ApnsHosts.ts";
import type { PushMessage } from "#server/definePush.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { pushDeliveries } from "#server/pushDeliveries.ts";
import { pushPhones, type ReceivedPush } from "#server/pushPhones.ts";
import { pushTransportLayer } from "#server/pushTransportLayer.ts";
import { fakeApns } from "#test/fakeApns.ts";
import { Notes, postgres, STORY_START, testDatabase } from "#test/fixture.ts";
import { providerKeys } from "#test/providerKeys.ts";
import { providerVerbs } from "#test/providerVerbs.ts";
import { type NoteAnswer, type PushEngine, serveAnswers } from "#test/pushEngine.ts";
import type { PushRegistration } from "#wire.ts";

export const push = storyKit({
	around: (effect) => withIsolatedDatabase(effect, { template: "migrated" }),
	clock: STORY_START,
	*create() {
		const database = yield* PostgresTestDatabase;
		const sql = yield* Effect.context<SqlClient.SqlClient | Reactivity.Reactivity>();
		const producerJobs = pgBossLayer({ connectionString: database.url }).pipe(
			Layer.provide(Layer.succeed(JobsClientFactory, makePgBossTesting().clientFactory)),
		);
		const producer = yield* Layer.build(
			Layer.mergeAll(Notes.producerLayer, PushDevices.layer, PgBossInspection.layer).pipe(
				Layer.provide(producerJobs),
				Layer.provide(Layer.succeedContext(sql)),
			),
		);
		const handled: NoteAnswer[] = [];
		const answers = { failures: 0, handled };
		const origin = yield* serveAnswers(answers);
		const apns = { production: yield* fakeApns(), sandbox: yield* fakeApns() };
		let grants = 0;
		const fcm = yield* fakeHttpService({
			routes: {
				grant: {
					method: "POST",
					path: "/token",
					reply: () => {
						grants += 1;
						return { body: { "access_token": `fcm-access-${grants}`, "expires_in": 3600, "token_type": "Bearer" } };
					},
				},
				send: { method: "POST", path: "/v1/projects/:project/:call", reply: () => ({ body: { name: "projects/notes/messages/1" } }) },
			},
		});
		yield* routeOutbound({ "fcm.googleapis.com": fcm.url, "oauth2.googleapis.com": fcm.url });
		const keys = providerKeys();
		const engine: PushEngine = {
			answers,
			apns,
			environment: {
				"APNS_KEY": keys.apnsPrivateKey,
				"APNS_KEY_ID": "KEY1234567",
				"APNS_TEAM_ID": "TEAM123456",
				"APNS_TOPIC": "com.example.notes",
				"FCM_SERVICE_ACCOUNT": JSON.stringify({
					"client_email": "push@notes-example.iam.gserviceaccount.com",
					"private_key": keys.googlePrivateKey,
					"private_key_id": "google-key-1",
					"project_id": "notes-example",
					"token_uri": "https://oauth2.googleapis.com/token",
				}),
			},
			failures: [],
			fcm,
			keys,
			logs: yield* logRecorder,
			origin,
			phones: yield* pushPhones(),
			process: Layer.empty,
			producer,
			sql,
			// send enqueues inside its SQL transaction at PostgreSQL's own time, so the controller reads real time to see those jobs as due.
			testing: makePgBossTesting(),
			transport: "phones",
			worker: undefined,
		};
		return engine;
	},
	inspect: (engine) => ({ logs: engine.logs.logs.map(({ message }) => message) }),
	layer: postgres,
	name: "sealed push over PostgreSQL, APNs and FCM",
	runIf: testDatabase,
	stages: ["transport", "phones"],
	verbs: (engine, story) => {
		const transport = Effect.suspend(() =>
			engine.transport === "phones"
				? Effect.succeed(engine.phones.layer)
				: Effect.succeed(
						pushTransportLayer().pipe(
							Layer.provide(FetchHttpClient.layer),
							Layer.provide(Layer.succeed(ApnsHosts, { development: engine.apns.sandbox.url, production: engine.apns.production.url })),
							Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(engine.environment))),
						),
					),
		);
		const buildWorker = Effect.gen(function* () {
			engine.worker = yield* Layer.build(
				Notes.workerLayer.pipe(
					Layer.provide(yield* transport),
					Layer.provide(pgBossLayer({ connectionString: (yield* PostgresTestDatabase).url })),
					Layer.provide(Layer.succeed(JobsClientFactory, engine.testing.clientFactory)),
					Layer.provide(engine.logs.layer),
					Layer.provide(Layer.succeedContext(engine.sql)),
				),
			).pipe(Effect.provide(engine.process));
		});
		const started = Effect.suspend(() => (engine.worker === undefined ? buildWorker : Effect.void));
		const failedJobs = Effect.gen(function* () {
			const jobs = yield* (yield* PgBossInspection).jobs(pushDeliveries);
			return jobs.filter(({ state }) => state === "failed");
		}).pipe(Effect.provideContext(engine.producer));
		// A worker that starts with this verb can fail a job before runUntilIdle reads which jobs had already failed, so the kit reads them
		// before the worker starts.
		const deliver = Effect.gen(function* () {
			const before = new Set((yield* failedJobs).map(({ id }) => id));
			yield* started;
			yield* engine.testing.runUntilIdle();
			engine.failures = (yield* failedJobs)
				.filter(({ id }) => !before.has(id))
				.map(({ output }) => ({ failure: failureText(output) ?? "no failure recorded" }));
		});
		const register = Effect.fnUntraced(function* (owner: string, registration: PushRegistration) {
			yield* Effect.flatMap(PushDevices, (devices) => devices.register(owner, registration)).pipe(Effect.provideContext(engine.producer));
		});
		return {
			...providerVerbs(engine, story.tell, deliver),
			answer: (notification: ReceivedPush, action: string) => {
				story.tell(`the phone posts the ${action} button's answer`);
				return engine.phones.answer(engine.origin, notification, action).pipe(Effect.provide(FetchHttpClient.layer));
			},
			answerFailsOnce: () =>
				Effect.sync(() => {
					engine.answers.failures = 1;
				}),
			answerFromTwoPhones: (notification: ReceivedPush, action: string) => {
				story.tell(`two phones post the ${action} button's answer at the same time`);
				const tap = engine.phones.answer(engine.origin, notification, action).pipe(Effect.provide(FetchHttpClient.layer));
				return Effect.all([tap, tap], { concurrency: "unbounded" });
			},
			deferredDeliveries: () => engine.testing.deferred(pushDeliveries),
			deliver: () => {
				story.tell("the delivery worker runs until its queue is idle");
				return deliver;
			},
			failedDeliveries: () => Effect.sync(() => engine.failures.map(({ failure }) => failure)),
			forget: (phone: string) =>
				Effect.gen(function* () {
					story.tell(`the app forgets ${phone}`);
					const { token } = yield* engine.phones.registration(phone);
					yield* Effect.flatMap(PushDevices, (devices) => devices.forget(token)).pipe(Effect.provideContext(engine.producer));
				}),
			handledAnswers: () => Effect.sync(() => [...engine.answers.handled]),
			nextPush: (phone: string) => engine.phones.nextPush(phone),
			open: engine.phones.open,
			ownedTables: () =>
				Effect.gen(function* () {
					const owned = yield* (yield* RepositoryModels).owned;
					return owned.map(({ owner, table }) => `${table}.${owner.column}`);
				}).pipe(
					Effect.provide(
						Layer.mergeAll(PushDevices.layer, PushAnswers.layer).pipe(Layer.provide(pushCrypto), Layer.provideMerge(collectRepositoryModels)),
					),
					Effect.provideContext(engine.sql),
				),
			received: engine.phones.received,
			recordedFailures: () =>
				Effect.sync(() =>
					engine.logs.logs.filter(({ annotations }) => annotations["job.outcome"] === "failed").map(({ cause }) => Cause.pretty(cause)),
				),
			register: (owner: string, phone: string, platform: "android" | "ios" = "ios", apns: "development" | "production" = "development") =>
				Effect.gen(function* () {
					story.tell(`${owner} allows notifications on ${phone}, and the app registers it`);
					yield* register(owner, yield* engine.phones.askForPush(phone, platform, apns));
				}),
			registeredToken: (phone: string) => Effect.map(engine.phones.registration(phone), ({ token }) => token),
			renewKey: (owner: string, phone: string) =>
				Effect.gen(function* () {
					story.tell(`${phone} makes a new device key, and the app registers it for ${owner}`);
					yield* register(owner, yield* engine.phones.renewKey(phone));
				}),
			renewToken: (owner: string, phone: string) =>
				Effect.gen(function* () {
					story.tell(`${phone} gets a new token for the same device key, and the app registers it for ${owner}`);
					yield* register(owner, yield* engine.phones.renewToken(phone));
				}),
			reRegister: (owner: string, phone: string) =>
				Effect.gen(function* () {
					story.tell(`${owner} signs in on ${phone}, and the app registers its token for ${owner}`);
					yield* register(owner, yield* engine.phones.registration(phone));
				}),
			retryNow: () => {
				story.tell("the delivery's retry becomes due");
				return engine.testing.runDueNow(pushDeliveries);
			},
			send: (owner: string, message: PushMessage<{ readonly noteId: string }>) => {
				story.tell(`the app sends ${owner} "${message.title}"`);
				return Notes.send(owner, message).pipe(
					Effect.provideContext(engine.producer),
					Effect.map(({ devices }) => ({ devices })),
					Effect.catchTag("PushTooLarge", ({ bytes }) => Effect.succeed(`refused: ${bytes} bytes is too large`)),
					Effect.catchTag("CollapseIdTooLong", ({ bytes }) => Effect.succeed(`refused: a collapse id of ${bytes} bytes is too long`)),
				);
			},
			startWorker: () => {
				story.tell("the delivery worker starts");
				return buildWorker.pipe(
					Effect.as("started"),
					Effect.catchIf(
						(error) => error instanceof Config.ConfigError,
						(error) => Effect.succeed(`configuration failed: ${error.message}`),
					),
				);
			},
			terminal: () => Effect.map(TestConsole.logLines, (lines) => lines.join("\n")),
			timePasses: (duration: "1 day" | "1 minute" | "50 minutes" | "6 minutes") => {
				story.tell(`${duration} passes`);
				return TestClock.adjust(duration);
			},
			uninstall: (phone: string) => {
				story.tell(`the app is removed from ${phone}`);
				return engine.phones.uninstall(phone);
			},
		};
	},
});
