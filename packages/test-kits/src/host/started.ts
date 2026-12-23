import { ConfigProvider, Effect, Layer, Redacted } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { AUTH_TEST_SECRET } from "#identity/adapters/betterAuth.ts";
import { makePgBossTesting, testRetryPolicy } from "#jobs/testing.ts";

const PUBLIC_URL = "https://app.example";
const PROXIED = { "HOST": "0.0.0.0", "PUBLIC_URL": PUBLIC_URL, "TRUSTED_PROXY": "127.0.0.1" };
// A deployment's proxy keeps the public address in these headers and calls the app by an internal name.
const FORWARDED = { "host": "internal.test", "x-forwarded-host": new URL(PUBLIC_URL).host, "x-forwarded-proto": "https" };

export interface StartedHostOptions {
	readonly behindProxy?: boolean;
	// A setting that is undefined is missing, also when the kit would have set it.
	readonly env?: Readonly<Record<string, string | undefined>>;
}

function settings(env: Readonly<Record<string, string | undefined>>) {
	const set = Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined);
	return ConfigProvider.layer(ConfigProvider.fromEnv({ env: Object.fromEntries(set) }));
}

export const startedHost = Effect.fn("TestKits.startedHost")(function* <A, E, R>(
	host: Layer.Layer<A | HttpServer.HttpServer, E, R>,
	{ behindProxy = false, env = {} }: StartedHostOptions = {},
) {
	const database = yield* PostgresTestDatabase;
	const jobs = makePgBossTesting({ retryPolicy: testRetryPolicy });
	const { layer: recorded, logs } = yield* logRecorder;
	const environment = settings({
		"BETTER_AUTH_SECRET": AUTH_TEST_SECRET,
		"DATABASE_URL": Redacted.value(database.url),
		"PORT": "0",
		...(behindProxy ? PROXIED : {}),
		...env,
	});
	const context = yield* Layer.build(Layer.provide(host, [Layer.succeed(JobsClientFactory, jobs.clientFactory), recorded, environment]));
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("A started host listens on a TCP port");
	}
	const listening = `http://127.0.0.1:${address.port}`;
	const baseUrl = behindProxy ? (yield* forwardingProxy(listening, { headers: FORWARDED })).url : listening;
	const origin = behindProxy ? PUBLIC_URL : baseUrl;
	return { baseUrl, context, jobs, logs, origin, visitor: () => httpVisitor(baseUrl, { baseUrl: origin }) };
});
