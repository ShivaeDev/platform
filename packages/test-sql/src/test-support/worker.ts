import * as PgClient from "@effect/sql-pg/PgClient";
import { Clock, ConfigProvider, Context, Effect, Exit, Fiber, Layer, Option, Scope } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { withLive } from "@shivaedev/test/withLive.ts";
import { countWords } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type WatchedClock, watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { processOwner, WorkerHost } from "#server/adapters/processOwner.ts";
import { CleanupClock } from "#server/clocks.ts";
import { PostgresTestDatabase, type PostgresTestServices } from "#server/database.ts";
import { databaseId } from "#server/databaseOwner.ts";
import { observeUntil } from "#server/observeUntil.ts";
import { makePostgresTestLayer, type PostgresTestOptions } from "#server/postgres.ts";
import { attempt } from "#test/outcome.ts";
import { adminUrl, itemsDatabase, testDatabase } from "#test/postgres.ts";
import { roleOf } from "#test/storyRole.ts";
import { withCatalogClock } from "#test/withCatalogClock.ts";

export interface WorkerEngine {
	readonly admin: SqlClient.SqlClient;
	readonly cleanupClock: WatchedClock;
	clone: string;
	readonly cloneScope: Scope.Closeable;
	environment: Readonly<Record<string, string>>;
	exitedWorkersDatabase: string;
	readonly host: string;
	options: PostgresTestOptions<unknown>;
	otherHostsDatabase: string;
	readonly roleScope: Scope.Closeable;
	seenByFixtures: string;
	services: Context.Context<PostgresTestDatabase | PostgresTestServices> | undefined;
	readonly workerScope: Scope.Closeable;
}

const ownedScope = Effect.acquireRelease(Scope.make(), (scope) => Scope.close(scope, Exit.void));

const create = Effect.gen(function* () {
	const clock = yield* TestClock.make();
	const cleanupClock = yield* watchedClock.pipe(Effect.provideService(Clock.Clock, clock));
	const roleScope = yield* ownedScope;
	const workerScope = yield* ownedScope;
	const engine: WorkerEngine = {
		admin: yield* SqlClient.SqlClient,
		cleanupClock,
		clone: "",
		cloneScope: yield* ownedScope,
		environment: {},
		exitedWorkersDatabase: "",
		host: (yield* processOwner).host,
		options: itemsDatabase,
		otherHostsDatabase: "",
		roleScope,
		seenByFixtures: "the fixtures did not run",
		services: undefined,
		workerScope,
	};
	return engine;
});

export function databasesOf(engine: WorkerEngine) {
	const admin = engine.admin;
	return Effect.map(admin`select 1 from pg_database where starts_with(datname, ${`effect_test_${engine.host}_`})`, (rows) =>
		countWords(rows.length, "database"),
	);
}

export const diskSettings = Effect.fnUntraced(function* ({ admin }: WorkerEngine) {
	const rows = yield* admin<{ setting: string }>`
		select name || '=' || setting as setting from pg_settings
		where name in ('fsync', 'full_page_writes', 'synchronous_commit') order by name`;
	return rows.map(({ setting }) => setting);
});

export const startWorker = Effect.fnUntraced(function* (engine: WorkerEngine) {
	engine.services = yield* Layer.buildWithScope(makePostgresTestLayer(engine.options), engine.workerScope).pipe(
		Effect.provideService(CleanupClock, engine.cleanupClock),
		Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown(engine.environment)),
	);
});

export const worker = storyKit({
	// Every worker that starts on a host drops what exited workers of that host left, so each story is a host of its own.
	around: (story) => withCatalogClock(story).pipe(Effect.provideServiceEffect(WorkerHost, databaseId)),
	clock: "test",
	create: () => create,
	inspect: ({ clone, exitedWorkersDatabase, host, otherHostsDatabase }) => ({ clone, exitedWorkersDatabase, host, otherHostsDatabase }),
	layer: PgClient.layer({ url: adminUrl }).pipe(Layer.provideMerge(Reactivity.layer)),
	name: "test worker",
	runIf: testDatabase,
	stages: ["configuration", "worker", "clone", "others", "drops"],
	verbs: (engine, story) => {
		const admin = engine.admin;
		function presence(name: string) {
			return Effect.map(admin`select 1 from pg_database where datname = ${name}`, (rows) => (rows.length > 0 ? "exists" : "dropped"));
		}
		const cloneSessions = Effect.suspend(() =>
			Effect.map(admin`select 1 from pg_stat_activity where datname = ${engine.clone}`, (rows) => countWords(rows.length, "session")),
		);
		return {
			cloneDatabase: () => {
				story.tell("the story checks whether the clone exists");
				return presence(engine.clone);
			},
			cloneSessions: () => {
				story.tell("the story reads how many sessions the clone has");
				return cloneSessions;
			},
			cloneSessionsOnceEnded: () => {
				story.tell("the story waits for the clone's sessions to end");
				return observeUntil(cloneSessions, (sessions) => sessions === "no sessions", "the clone's sessions to end");
			},
			closeClone: () => {
				story.tell("the story closes its clone");
				return Effect.gen(function* () {
					const closing = yield* Effect.forkDetach(Scope.close(engine.cloneScope, Exit.void));
					const closed = yield* withLive(Effect.timeoutOption(Fiber.join(closing), "5 seconds"));
					return Option.isSome(closed) ? "closed" : "still waiting";
				});
			},
			closeWorker: () => {
				story.tell("the worker closes");
				return Scope.close(engine.workerScope, Exit.void);
			},
			connectionsReturn: () => {
				story.tell("the worker's role may open connections again");
				return admin`alter role ${admin(roleOf(engine.options.url))} connection limit -1`;
			},
			databases: () => {
				story.tell("the story counts the worker's databases");
				return databasesOf(engine);
			},
			databasesSeenByFixtures: () => {
				story.tell("the story reads how many databases the worker had while its fixtures ran");
				return Effect.sync(() => engine.seenByFixtures);
			},
			diskSettingsOnceApplied: () => {
				story.tell("the server applies its new settings");
				return observeUntil(diskSettings(engine), (settings) => !settings.includes("=on"), "the server to stop waiting for the disk");
			},
			exitedWorkersDatabase: () => {
				story.tell("the story checks whether the exited worker's database exists");
				return presence(engine.exitedWorkersDatabase);
			},
			otherHostsDatabase: () => {
				story.tell("the story checks whether the other host's database exists");
				return presence(engine.otherHostsDatabase);
			},
			retryIntervalPasses: () => {
				story.tell("100 milliseconds pass and the worker finishes its cleanup");
				return Effect.gen(function* () {
					yield* engine.cleanupClock.adjust("100 millis");
					if (engine.services === undefined) {
						return yield* Effect.die(new Error("Start the worker first"));
					}
					yield* Context.get(engine.services, PostgresTestDatabase).awaitCleanup;
				});
			},
			startAnotherWorker: () => {
				story.tell("another worker starts on this host");
				return Effect.scoped(Layer.build(makePostgresTestLayer(engine.options)));
			},
			startWorker: () => {
				story.tell("the worker starts");
				return attempt(startWorker(engine));
			},
		};
	},
});
