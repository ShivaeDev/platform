import { Cause, Config, ConfigProvider, Context, Deferred, Duration, Effect, Layer, Redacted } from "effect";
import { FetchHttpClient } from "effect/http";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import * as TestConsole from "effect/testing/TestConsole";
import { OpenSessions } from "@shivaedev/identity/server/OpenSessions.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { workerLayer } from "@shivaedev/jobs/server/workerLayer.ts";
import { collectRepositoryModels, RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { makePgBossTesting, type PgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ApnsHosts } from "#server/ApnsHosts.ts";
import { chooseKind } from "#server/chooseKind.ts";
import { devicesOf } from "#server/devicesOf.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import { PushChoices } from "#server/PushChoices.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { pushDeliveries } from "#server/pushDeliveries.ts";
import { pushPhones } from "#server/pushPhones.ts";
import { pushTransportLayer } from "#server/pushTransportLayer.ts";
import { deliveryFailure } from "#test/deliveryFailure.ts";
import { fakeApns } from "#test/fakeApns.ts";
import { fakeFcm } from "#test/fakeFcm.ts";
import { Notes, postgres, STORY_START, testDatabase } from "#test/fixture.ts";
import { commentMessage, frostMessage, harvestMessage, leakMessage, type NotesMessage, pearsMessage, taskMessage } from "#test/messages.ts";
import { phoneVerbs } from "#test/phoneVerbs.ts";
import { providerKeys } from "#test/providerKeys.ts";
import { providerVerbs } from "#test/providerVerbs.ts";
import { type HandledAnswer, type PushEngine, serveAnswers } from "#test/pushEngine.ts";

const keys = providerKeys();

function appleHost(url: string) {
	return { channels: url, messages: url };
}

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
			Layer.merge(queueLayer(Notes.registration.jobs), Notes.registration.services).pipe(
				Layer.provide(producerJobs),
				Layer.provide(Layer.succeedContext(sql)),
			),
		);
		const handled: HandledAnswer[] = [];
		const answers = { failures: 0, handled };
		const origin = yield* serveAnswers(answers);
		const apns = { production: yield* fakeApns(), sandbox: yield* fakeApns() };
		const engine: PushEngine = {
			answers,
			apns,
			endedSessions: new Set(),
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
			fcm: yield* fakeFcm(),
			keys,
			logs: yield* logRecorder,
			origin,
			phoneNames: [],
			phones: yield* pushPhones(),
			process: Layer.empty,
			producer,
			sql,
			testing: makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) }),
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
		function transport(environment: PushEngine["environment"]) {
			return engine.transport === "phones"
				? engine.phones.layer
				: pushTransportLayer().pipe(
						Layer.provide(FetchHttpClient.layer),
						Layer.provide(
							Layer.succeed(ApnsHosts, { development: appleHost(engine.apns.sandbox.url), production: appleHost(engine.apns.production.url) }),
						),
						Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(environment))),
					);
		}
		const buildWorker = Effect.fnUntraced(function* (environment: PushEngine["environment"], { clientFactory }: PgBossTesting) {
			return yield* Layer.build(
				workerLayer(Notes.registration.jobs).pipe(
					Layer.provide(Layer.merge(queueLayer(Notes.registration.jobs), Notes.registration.services)),
					Layer.provide(transport(environment)),
					Layer.provide(pgBossLayer({ connectionString: (yield* PostgresTestDatabase).url })),
					Layer.provide(Layer.succeed(JobsClientFactory, clientFactory)),
					Layer.provide(Layer.succeed(OpenSessions, { isOpen: (session) => Effect.sync(() => !engine.endedSessions.has(session)) })),
					Layer.provide(engine.logs.layer),
					Layer.provide(Layer.succeedContext(engine.sql)),
				),
			).pipe(Effect.provide(engine.process));
		});
		const started = Effect.suspend(() =>
			engine.worker === undefined
				? Effect.tap(buildWorker(engine.environment, engine.testing), (worker) =>
						Effect.sync(() => {
							engine.worker = worker;
						}),
					)
				: Effect.void,
		);
		const deliveries = Effect.suspend(() => engine.testing.jobs(pushDeliveries));
		const deliver = Effect.andThen(
			started,
			Effect.suspend(() => engine.testing.runUntilIdle()),
		);
		return {
			...providerVerbs(engine, story.tell, deliver),
			...phoneVerbs(engine, story.tell),
			answerFailsOnce: () =>
				Effect.sync(() => {
					engine.answers.failures = 1;
				}),
			appForgetsToLog: () => {
				story.tell("a new version of the app knows no answer that logs");
				return Effect.flatMap(SqlClient.SqlClient, (sql) => sql`update push_answers set data = replace(data, '"Log"', '"Note"')`).pipe(
					Effect.provideContext(engine.sql),
					Effect.asVoid,
				);
			},
			deliver: () => {
				story.tell("the delivery worker runs until its queue is idle");
				return deliver;
			},
			deliveryTo: (phone: string) =>
				Effect.gen(function* () {
					const { token } = yield* engine.phones.registration(phone);
					const found = (yield* deliveries).find(({ data }) => Redacted.value(data.token) === token);
					const failure = deliveryFailure(found?.output);
					return failure === undefined ? found?.state : `${found?.state}: ${failure}`;
				}),
			endsSessionOn: (phone: string) => {
				story.tell(`somebody ends the session on ${phone} from another device`);
				return Effect.sync(() => engine.endedSessions.add(`the session on ${phone}`));
			},
			handledAnswers: () => Effect.sync(() => [...engine.answers.handled]),
			loggedText: () =>
				Effect.sync(() =>
					engine.logs.logs.map(({ annotations, cause, message }) => `${message} ${JSON.stringify(annotations)} ${Cause.pretty(cause)}`).join("\n"),
				),
			ownedTables: () =>
				Effect.gen(function* () {
					const owned = yield* (yield* RepositoryModels).owned;
					return owned.map(({ owner, table }) => `${table}.${owner.column}${owner.device ? " of a device" : ""}`);
				}).pipe(
					Effect.provide(
						Layer.mergeAll(PushDevices.layer, PushChoices.layer, PushAnswers.layer, PushStanding.layer).pipe(
							Layer.provideMerge(collectRepositoryModels),
						),
					),
					Effect.provideContext(engine.sql),
				),
			pearsAre: (owner: string, done: number) => {
				story.tell(`the app changes what ${owner} sees of the pears to ${done * 100} %`);
				return Notes.update(owner, "pears", pearsMessage(done)).pipe(Effect.provideContext(engine.producer));
			},
			retryWait: () =>
				Effect.map(deliveries, (jobs) =>
					jobs.flatMap(({ startAfter, startedOn, state }) =>
						state === "retry" && startedOn !== null ? [(startAfter.getTime() - startedOn.getTime()) / 1000] : [],
					),
				),
			send: (owner: string, message: NotesMessage) => {
				story.tell(`the app sends ${owner} "${message.title}"`);
				return Notes.send(owner, "notes", message).pipe(
					Effect.provideContext(engine.producer),
					Effect.map(({ devices }) => ({ devices })),
				);
			},
			silences: (owner: string, kind: "harvest" | "notes") => {
				story.tell(`${owner} wants ${kind} without a sound`);
				return chooseKind(owner, kind, { silent: true, wanted: true }).pipe(Effect.provideContext(engine.producer));
			},
			startsDryer: (owner: string) => {
				story.tell(`the app keeps ${owner} posted on the pears in the dryer`);
				return Notes.send(owner, "pears", pearsMessage(0)).pipe(Effect.provideContext(engine.producer), Effect.asVoid);
			},
			startWorkerWith: (changes: PushEngine["environment"]) => {
				story.tell(`the delivery worker starts with ${JSON.stringify(changes)}`);
				engine.transport = "providers";
				return buildWorker({ ...engine.environment, ...changes }, makePgBossTesting()).pipe(
					Effect.scoped,
					Effect.as("started"),
					Effect.catchIf(
						(error) => error instanceof Config.ConfigError,
						(error) => Effect.succeed(`configuration failed: ${error.message}`),
					),
				);
			},
			stillRegistered: (owner: string) =>
				Effect.gen(function* () {
					const tokens = new Set((yield* devicesOf(owner)).map(({ token }) => token));
					return yield* Effect.filter(engine.phoneNames, (phone) => Effect.map(engine.phones.registration(phone), ({ token }) => tokens.has(token)));
				}).pipe(Effect.provideContext(engine.producer)),
			taskIs: (owner: string, id: string, mood: "dry" | "wet") => {
				story.tell(`the app shows ${owner} the ${id} as ${mood}`);
				return Notes.update(owner, "tasks", taskMessage(id, mood)).pipe(Effect.provideContext(engine.producer));
			},
			tellsOfComment: (owner: string, comment: { readonly author: string; readonly noteId: string }) => {
				story.tell(`the app tells ${owner} that ${comment.author} wrote on the note ${comment.noteId}`);
				return Notes.send(owner, "comments", commentMessage(comment)).pipe(Effect.provideContext(engine.producer), Effect.asVoid);
			},
			tellsOfFrost: (owner: string, plant: string) => {
				story.tell(`the app reminds ${owner} without a sound to bring in the ${plant}`);
				return Notes.send(owner, "frost", frostMessage(plant)).pipe(Effect.provideContext(engine.producer), Effect.asVoid);
			},
			tellsOfHarvest: (owner: string, plant: string) => {
				story.tell(`the app reminds ${owner} to pick the ${plant}`);
				return Notes.send(owner, "harvest", harvestMessage(plant)).pipe(Effect.provideContext(engine.producer), Effect.asVoid);
			},
			tellsOfLeak: (owner: string, plant: string) => {
				story.tell(`the app warns ${owner} at once that the ${plant} stands in water`);
				return Notes.send(owner, "leaks", leakMessage(plant)).pipe(Effect.provideContext(engine.producer), Effect.asVoid);
			},
			tellsOfTask: (owner: string, id: string, mood: "dry" | "wet") => {
				story.tell(`the app reminds ${owner} to water the ${id}`);
				return Notes.send(owner, "tasks", taskMessage(id, mood)).pipe(Effect.provideContext(engine.producer), Effect.asVoid);
			},
			tellsOfTaskTwiceAtOnce: (owner: string, id: string) => {
				story.tell(`two requests remind ${owner} of the ${id} at the same moment`);
				function send(mood: "dry" | "wet") {
					return Notes.send(owner, "tasks", taskMessage(id, mood));
				}
				// The second starts while the first has sent but not committed yet.
				return Effect.gen(function* () {
					const sent = yield* Deferred.make<void>();
					const sql = yield* SqlClient.SqlClient;
					const first = send("dry").pipe(Effect.andThen(Deferred.succeed(sent, undefined)), Effect.andThen(sql`select pg_sleep(0.3)`), transact());
					const second = Deferred.await(sent).pipe(Effect.andThen(send("wet")));
					yield* Effect.all([first, second], { concurrency: "unbounded", discard: true });
				}).pipe(Effect.provideContext(Context.merge(engine.sql, engine.producer)));
			},
			terminal: () => Effect.map(TestConsole.logLines, (lines) => lines.join("\n")),
			timePasses: (duration: Duration.Input) => {
				story.tell(`${Duration.format(Duration.fromInputUnsafe(duration))} pass`);
				return engine.worker === undefined ? TestClock.adjust(duration) : engine.testing.timePasses(duration);
			},
			turns: (owner: string, kind: "comments" | "harvest" | "notes", wanted: boolean) => {
				story.tell(`${owner} turns ${kind} ${wanted ? "on" : "off"}`);
				return chooseKind(owner, kind, { wanted }).pipe(Effect.provideContext(engine.producer));
			},
			withdrawsHarvest: (owner: string) => {
				story.tell(`${owner} picked it, and the app takes the reminder back`);
				return Notes.withdraw(owner, "harvest").pipe(Effect.provideContext(engine.producer));
			},
			withdrawsPears: (owner: string) => {
				story.tell(`the pears are dry, and the app takes ${owner}'s notification back`);
				return Notes.withdraw(owner, "pears").pipe(Effect.provideContext(engine.producer));
			},
			withdrawsTask: (owner: string, id?: string) => {
				story.tell(`the app takes ${id === undefined ? "every task" : `the task of the ${id}`} back from ${owner}`);
				return (id === undefined ? Notes.withdraw(owner, "tasks") : Notes.withdraw(owner, "tasks", id)).pipe(Effect.provideContext(engine.producer));
			},
		};
	},
});
