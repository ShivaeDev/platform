import { ConfigProvider, Duration, Effect, Layer, Redacted } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import type { AuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { tables } from "@shivaedev/identity/server/better-auth/tables.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { AUTH_TEST_SECRET, type MintOptions, mintUser } from "#identity/adapters/betterAuth.ts";
import { makePgBossTesting, testRetryPolicy } from "#jobs/testing.ts";

const PUBLIC_URL = "https://app.example";
const PROXIED = { "HOST": "0.0.0.0", "PUBLIC_URL": PUBLIC_URL, "TRUSTED_PROXY": "127.0.0.1" };
// A deployment's proxy keeps the public address in these headers and calls the app by an internal name.
const FORWARDED = { "host": "internal.test", "x-forwarded-host": new URL(PUBLIC_URL).host, "x-forwarded-proto": "https" };

export interface StartedHostOptions<TAuth extends AuthDeclaration = AuthDeclaration> {
	readonly auth?: TAuth;
	readonly behindProxy?: boolean;
	readonly env?: Readonly<Record<string, string | undefined>>;
}

function settings(env: Readonly<Record<string, string | undefined>>) {
	const set = Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined);
	return ConfigProvider.layer(ConfigProvider.fromEnv({ env: Object.fromEntries(set) }));
}

export const startedHost = Effect.fn("TestKits.startedHost")(function* <A, E, R, TAuth extends AuthDeclaration>(
	host: Layer.Layer<A | HttpServer.HttpServer, E, R>,
	{ auth, behindProxy = false, env = {} }: StartedHostOptions<TAuth> = {},
) {
	const database = yield* PostgresTestDatabase;
	const clock = yield* TestClock.testClockWith(Effect.succeed);
	// A host in a kit's `layer` starts before its stories, in real time, and its jobs live there too.
	const inStory = "withLive" in clock;
	const jobs = makePgBossTesting({ ...(inStory ? { clock } : {}), retryPolicy: testRetryPolicy });
	const { layer: recorded, logs } = yield* logRecorder;
	const environment = settings({
		"BETTER_AUTH_SECRET": AUTH_TEST_SECRET,
		"DATABASE_URL": Redacted.value(database.url),
		"PORT": "0",
		...(behindProxy ? PROXIED : {}),
		...env,
	});
	const context = yield* Layer.build(
		host.pipe(Layer.provide([Layer.succeed(JobsClientFactory, jobs.clientFactory), environment]), Layer.provideMerge(recorded)),
	);
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("A started host listens on a TCP port");
	}
	const listening = `http://127.0.0.1:${address.port}`;
	const baseUrl = behindProxy ? (yield* forwardingProxy(listening, { headers: FORWARDED })).url : listening;
	const origin = behindProxy ? PUBLIC_URL : baseUrl;
	function visitor() {
		return httpVisitor(baseUrl, { baseUrl: origin });
	}
	const signedIn = Effect.fnUntraced(function* (name: string, options?: MintOptions<TAuth>) {
		if (auth === undefined) {
			return yield* Effect.die("Nobody can sign in to a host without `auth`: give startedHost the app's declaration");
		}
		const { cookies, user } = yield* mintUser(auth, { origin }, name, options);
		const person = yield* visitor();
		yield* person.seedCookies(cookies);
		return { ...person, user };
	});
	const timePasses = Effect.fnUntraced(function* (duration: Duration.Input) {
		if (auth !== undefined) {
			const sql = (yield* SqlClient.SqlClient).withoutTransforms();
			const { session } = tables(auth.options);
			const [expiresAt, updatedAt] = [sql(session.expiresAt), sql(session.updatedAt)];
			const passed = sql`${Duration.toMillis(duration)} * interval '1 millisecond'`;
			yield* sql`update ${sql(session.table)} set ${expiresAt} = ${expiresAt} + ${passed}, ${updatedAt} = ${updatedAt} + ${passed}`;
		}
		yield* inStory ? jobs.timePasses(duration) : TestClock.adjust(duration);
	});
	return { baseUrl, context, jobs, logs, origin, signedIn, timePasses, visitor };
});
