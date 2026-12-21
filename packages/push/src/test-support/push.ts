import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { ByteSize, Cause, Config, ConfigProvider, Context, Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpIncomingMessage, HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import * as TestConsole from "effect/testing/TestConsole";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { makePgBossTesting, type PgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ApnsHosts } from "#server/ApnsHosts.ts";
import type { PushMessage } from "#server/definePush.ts";
import { PushDevices } from "#server/PushDevices.ts";
import type { PushAnswer } from "#server/pushAnswerRoute.ts";
import { pushPhones, type ReceivedPush } from "#server/pushPhones.ts";
import { pushTransportLayer } from "#server/pushTransportLayer.ts";
import { fakeApns } from "#test/fakeApns.ts";
import { Notes, postgres, testDatabase } from "#test/fixture.ts";
import { type ProviderKeys, providerKeys, readJwt } from "#test/providerKeys.ts";

type NoteAnswer = PushAnswer<{ readonly noteId: string }>;

// appHost's default body limit, which the answer route needs from a server built outside it.
const hostRequestLimit = HttpRouter.middleware(
	(effect) => Effect.provideService(effect, HttpIncomingMessage.MaxBodySize, ByteSize.bytes(1024 * 1024)),
	{ global: true },
);

const Grant = Schema.Struct({ assertion: Schema.String, grantType: Schema.String }).pipe(Schema.encodeKeys({ grantType: "grant_type" }));

const serveAnswers = Effect.fnUntraced(function* (answers: { failures: number; readonly handled: NoteAnswer[] }) {
	const database = yield* Effect.context<SqlClient.SqlClient | Reactivity.Reactivity>();
	const server = yield* Layer.build(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }));
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(server));
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("Push stories need a TCP listener");
	}
	const route = Notes.answerRoute((answer) =>
		Effect.gen(function* () {
			if (answers.failures > 0) {
				answers.failures -= 1;
				return yield* Effect.die("the app's answer handler failed");
			}
			answers.handled.push(answer);
			return answer.action === "log" ? { body: `Note ${answer.data.noteId} is logged`, title: "Logged" } : undefined;
		}),
	);
	yield* Layer.build(HttpRouter.serve(Layer.merge(route, hostRequestLimit), { disableLogger: true })).pipe(
		Effect.provideContext(Context.merge(server, database)),
	);
	return `http://127.0.0.1:${address.port}`;
});

interface PushEngine {
	readonly answers: { failures: number; readonly handled: NoteAnswer[] };
	readonly apns: { readonly production: Effect.Success<ReturnType<typeof fakeApns>>; readonly sandbox: Effect.Success<ReturnType<typeof fakeApns>> };
	environment: Record<string, string>;
	failures: readonly { readonly failure: string }[];
	readonly fcm: Effect.Success<ReturnType<typeof fakeHttpService>>;
	readonly keys: ProviderKeys;
	readonly logs: LogRecorder;
	readonly origin: string;
	readonly phones: Effect.Success<ReturnType<typeof pushPhones>>;
	process: Layer.Layer<never>;
	readonly producer: Context.Context<Layer.Success<typeof Notes.producerLayer> | Layer.Success<typeof PushDevices.layer>>;
	readonly sql: Context.Context<SqlClient.SqlClient | Reactivity.Reactivity>;
	readonly testing: PgBossTesting;
	transport: "phones" | "providers";
	worker: Context.Context<never> | undefined;
}

export const push = storyKit({
	around: (effect) => withIsolatedDatabase(effect, { template: "migrated" }),
	clock: "test",
	*create() {
		const database = yield* PostgresTestDatabase;
		const sql = yield* Effect.context<SqlClient.SqlClient | Reactivity.Reactivity>();
		const producerJobs = pgBossLayer({ connectionString: database.url }).pipe(
			Layer.provide(Layer.succeed(JobsClientFactory, makePgBossTesting().clientFactory)),
		);
		const producer = yield* Layer.build(
			Layer.merge(Notes.producerLayer, PushDevices.layer).pipe(Layer.provide(producerJobs), Layer.provide(Layer.succeedContext(sql))),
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
		return {
			answer: (notification: ReceivedPush, action: string) => {
				story.tell(`the phone posts the ${action} button's answer`);
				return engine.phones.answer(engine.origin, notification, action).pipe(Effect.provide(FetchHttpClient.layer));
			},
			answerFailsOnce: () =>
				Effect.sync(() => {
					engine.answers.failures = 1;
				}),
			apnsAnswersNext: (status: number, reason?: string) => {
				story.tell(`APNs will answer ${status}${reason === undefined ? "" : ` ${reason}`}`);
				return engine.apns.production.answerNext(status, reason).pipe(Effect.andThen(engine.apns.sandbox.answerNext(status, reason)));
			},
			apnsRequests: (host: "production" | "sandbox" = "production") => engine.apns[host].requests(),
			deferredDeliveries: () => engine.testing.deferred(Notes.queue),
			deliver: () => {
				story.tell("the delivery worker runs until its queue is idle");
				return started.pipe(
					Effect.andThen(engine.testing.runUntilIdle()),
					Effect.tap((failed) =>
						Effect.sync(() => {
							engine.failures = failed;
						}),
					),
					Effect.asVoid,
				);
			},
			failedDeliveries: () => Effect.sync(() => engine.failures.map(({ failure }) => failure)),
			fcmRequests: (route: "grant" | "send") =>
				Effect.sync(() =>
					engine.fcm.requests
						.filter((request) => request.path.includes(route === "grant" ? "/token" : "/v1/projects/"))
						.map(({ body, headers, path, status }) => ({ authorization: headers.authorization, body: body.toString(), path, status })),
				),
			fcmScript: engine.fcm.scriptFault,
			forget: (phone: string) =>
				Effect.gen(function* () {
					story.tell(`the app forgets ${phone}`);
					const { token } = yield* engine.phones.registration(phone);
					yield* Effect.flatMap(PushDevices, (devices) => devices.forget(token)).pipe(Effect.provideContext(engine.producer));
				}),
			grantClaims: (request: string) => {
				const { assertion } = Schema.decodeUnknownSync(Grant)(Object.fromEntries(new URLSearchParams(request)));
				return Effect.succeed(readJwt(assertion, engine.keys.googlePublicKey));
			},
			handledAnswers: () => Effect.sync(() => [...engine.answers.handled]),
			nextPush: (phone: string) => engine.phones.nextPush(phone),
			open: engine.phones.open,
			providerToken: (authorization: string | undefined) =>
				Effect.succeed(readJwt((authorization ?? "").replace(/^bearer /u, ""), engine.keys.apnsPublicKey)),
			received: engine.phones.received,
			recordedFailures: () =>
				Effect.sync(() =>
					engine.logs.logs.filter(({ annotations }) => annotations["job.outcome"] === "failed").map(({ cause }) => Cause.pretty(cause)),
				),
			register: (owner: string, phone: string, platform: "android" | "ios" = "ios", apns: "development" | "production" = "development") =>
				Effect.gen(function* () {
					story.tell(`${owner} allows notifications on ${phone}, and the app registers it`);
					const registration = yield* engine.phones.askForPush(phone, platform, apns);
					yield* Effect.flatMap(PushDevices, (devices) => devices.register(owner, registration)).pipe(Effect.provideContext(engine.producer));
				}),
			reRegister: (owner: string, phone: string) =>
				Effect.gen(function* () {
					story.tell(`${owner} signs in on ${phone}, and the app registers its token for ${owner}`);
					const registration = yield* engine.phones.registration(phone);
					yield* Effect.flatMap(PushDevices, (devices) => devices.register(owner, registration)).pipe(Effect.provideContext(engine.producer));
				}),
			retryNow: () => {
				story.tell("the delivery's retry becomes due");
				return engine.testing.runDueNow(Notes.queue);
			},
			send: (owner: string, message: PushMessage<{ readonly noteId: string }>) => {
				story.tell(`the app sends ${owner} "${message.title}"`);
				return Notes.send(owner, message).pipe(
					Effect.provideContext(engine.producer),
					Effect.map(({ devices }) => ({ devices })),
					Effect.catchTag("PushTooLarge", ({ bytes }) => Effect.succeed(`refused: ${bytes} bytes is too large`)),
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
			timePasses: (duration: "1 day" | "1 minute" | "50 minutes") => {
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

export const providers = push.trait("transport", "the worker sends through APNs and FCM with the app's keys", (engine) => {
	engine.transport = "providers";
});

export function deployedWithout(variable: "APNS_KEY" | "FCM_SERVICE_ACCOUNT") {
	return push.trait("transport", `a deployment runs the worker without ${variable}`, (engine) => {
		engine.transport = "providers";
		engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" }));
		const { [variable]: _left, ...rest } = engine.environment;
		engine.environment = rest;
	});
}

export function developmentWithout(variable: "APNS_KEY" | "FCM_SERVICE_ACCOUNT") {
	return push.trait("transport", `a development process runs the worker without ${variable}`, (engine) => {
		engine.transport = "providers";
		engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "development" }));
		const { [variable]: _left, ...rest } = engine.environment;
		engine.environment = rest;
	});
}

export function configured(variable: "APNS_KEY" | "FCM_SERVICE_ACCOUNT", value: string) {
	return push.trait("transport", `the worker's ${variable} holds "${value}"`, (engine) => {
		engine.transport = "providers";
		engine.environment = { ...engine.environment, [variable]: value };
	});
}
