import { ConfigProvider, type Context, Duration, Effect, Layer, Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import type { AuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { tables } from "@shivaedev/identity/server/better-auth/tables.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { AUTH_TEST_SECRET } from "#identity/adapters/betterAuth.ts";
import { makePgBossTesting, testRetryPolicy } from "#jobs/testing.ts";

export type StoryApp = AppDescription & { readonly auth?: AuthDeclaration };

export interface StoryProcessOptions {
	readonly env?: Readonly<Record<string, string | undefined>>;
	readonly replacements?: Layer.Layer<never>;
}

// The stories of all test workers share one PostgreSQL, so each process opens few connections.
const STORY_CONNECTIONS = 3;

export function storyApp<const TApp extends AppDescription>(app: TApp, replacements: Layer.Layer<never> = Layer.empty) {
	return {
		...app,
		database: { ...app.database, maxConnections: STORY_CONNECTIONS },
		...(app.jobs === undefined ? {} : { jobs: { ...app.jobs, maxConnections: STORY_CONNECTIONS } }),
		replacements: Layer.mergeAll(Layer.empty, app.replacements ?? Layer.empty, replacements),
	};
}

function settings(env: Readonly<Record<string, string | undefined>>) {
	const set = Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined);
	return ConfigProvider.layer(ConfigProvider.fromEnv({ env: Object.fromEntries(set) }));
}

const sessionsLast = Effect.fnUntraced(function* (auth: AuthDeclaration, duration: Duration.Input) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const { session } = tables(auth.options);
	const [expiresAt, updatedAt] = [sql(session.expiresAt), sql(session.updatedAt)];
	const passed = sql`${Duration.toMillis(duration)} * interval '1 millisecond'`;
	yield* sql`update ${sql(session.table)} set ${expiresAt} = ${expiresAt} + ${passed}, ${updatedAt} = ${updatedAt} + ${passed}`;
});

export const storyProcess = Effect.fnUntraced(function* <A, E, R>(
	{ auth }: StoryApp,
	process: Layer.Layer<A, E, R>,
	env: StoryProcessOptions["env"],
) {
	const database = yield* PostgresTestDatabase;
	const clock = yield* TestClock.testClockWith(Effect.succeed);
	// A host in a kit's `layer` starts before its stories, in real time, and its jobs live there too.
	const inStory = "withLive" in clock;
	const jobs = makePgBossTesting({ ...(inStory ? { clock } : {}), retryPolicy: testRetryPolicy });
	const { layer: recorded, logs, untilLogged } = yield* logRecorder;
	const environment = settings({
		"BETTER_AUTH_SECRET": AUTH_TEST_SECRET,
		"DATABASE_URL": Redacted.value(database.url),
		...env,
	});
	const context: Context.Context<A> = yield* Layer.build(
		process.pipe(Layer.provide([Layer.succeed(JobsClientFactory, jobs.clientFactory), environment]), Layer.provideMerge(recorded)),
	);
	const timePasses = Effect.fnUntraced(function* (duration: Duration.Input) {
		if (auth !== undefined) {
			yield* sessionsLast(auth, duration);
		}
		yield* inStory ? jobs.timePasses(duration) : TestClock.adjust(duration);
	});
	return { context, jobs, logs, timePasses, untilLogged };
});

export type StoryProcess<TServices> = Effect.Success<ReturnType<typeof storyProcess<TServices, unknown, unknown>>>;
