import { randomUUID } from "node:crypto";
import { Effect, Fiber, Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { transact } from "@shivaedev/sql/transact.ts";
import { answerOf } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { PostgresTestDatabase } from "#server/database.ts";
import { observeUntil } from "#server/observeUntil.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { withTestTransaction } from "#server/withTestTransaction.ts";
import { attempt } from "#test/outcome.ts";
import { adminUrl, currentDatabase, items, itemsDatabase, testDatabase, writeItem } from "#test/postgres.ts";
import { withCatalogClock } from "#test/withCatalogClock.ts";

type Ending = "fails" | "dies";

const marker = `wrappers_${randomUUID().replaceAll("-", "")}`;
const url = new URL(Redacted.value(adminUrl));
url.searchParams.set("application_name", marker);

function ends(ending: Ending) {
	return ending === "fails" ? Effect.fail("rejected") : Effect.die(new Error("assertion failed"));
}

function sessionsIn(database: string) {
	return Effect.flatMap(SqlClient.SqlClient, (sql) =>
		Effect.map(
			sql<{ count: number }>`select count(*)::int as count from pg_stat_activity where application_name = ${marker} and datname = ${database}`,
			([row]) => row?.count ?? 0,
		),
	);
}

const occupyPool = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql.reserve;
	yield* sql.reserve;
});

export const wrappers = storyKit({
	around: withCatalogClock,
	clock: "test",
	create: () =>
		Effect.succeed<{ blockDatabase: string; waiting: Fiber.Fiber<unknown, unknown> | undefined }>({ blockDatabase: "", waiting: undefined }),
	inspect: ({ blockDatabase }) => ({ blockDatabase }),
	layer: makePostgresTestLayer({ ...itemsDatabase, url: Redacted.make(url.toString()) }),
	name: "test wrappers",
	runIf: testDatabase,
	stages: ["pool"],
	verbs: (engine, story) => ({
		administrationSessions: () => {
			story.tell("the story waits for the worker's administration sessions to end");
			return observeUntil(sessionsIn(url.pathname.slice(1)), (count) => count === 0, "the worker's administration sessions to end");
		},
		blockDatabase: () => {
			story.tell("the story awaits cleanup and checks whether the isolated block's database remains");
			return Effect.gen(function* () {
				yield* (yield* PostgresTestDatabase).awaitCleanup;
				const sql = yield* SqlClient.SqlClient;
				const rows = yield* sql`select 1 from pg_database where datname = ${engine.blockDatabase}`;
				return rows.length > 0 ? "exists" : "dropped";
			});
		},
		connectionsOfBusyClone: () => {
			story.tell("six queries in one clone ask for a connection of their own at once");
			return Effect.gen(function* () {
				const shared = yield* SqlClient.SqlClient;
				return yield* withIsolatedDatabase(
					Effect.gen(function* () {
						const sql = yield* SqlClient.SqlClient;
						const clone = yield* currentDatabase;
						yield* occupyPool;
						yield* Effect.forEach([3, 4, 5, 6], () => sql.reserve, { concurrency: "unbounded" }).pipe(Effect.forkScoped({ startImmediately: true }));
						const sessions = Effect.provideService(sessionsIn(clone), SqlClient.SqlClient, shared);
						return yield* observeUntil(sessions, (count) => count > 0, "the clone's sessions", { stableReads: 20 });
					}),
				);
			});
		},
		inRollbackTest: <A, E, R>(effect: Effect.Effect<A, E, R>) => {
			story.tell("a rollback test runs");
			return withTestTransaction(effect);
		},
		interruptRollbackTest: () => {
			story.tell("the waiting rollback test is interrupted");
			return Effect.gen(function* () {
				if (engine.waiting === undefined) {
					return yield* Effect.die(new Error("Start a rollback test first"));
				}
				yield* Fiber.interrupt(engine.waiting);
				return answerOf(yield* Fiber.await(engine.waiting));
			});
		},
		isolatedBlockThat: (ending: Ending) => {
			story.tell(`an isolated block ${ending}`);
			return attempt(
				withIsolatedDatabase(
					Effect.gen(function* () {
						engine.blockDatabase = yield* currentDatabase;
						yield* ends(ending);
					}),
				),
			);
		},
		items: () => {
			story.tell("the story reads the items");
			return items;
		},
		nestedTransactionFails: (value: string) => {
			story.tell(`a nested transaction writes "${value}" and fails`);
			return Effect.ignore(transact(Effect.andThen(writeItem(value), Effect.fail("rejected"))));
		},
		rollbackTestIsWaiting: () => {
			story.tell("the story checks whether the rollback test still waits for a connection");
			return Effect.sync(() => engine.waiting?.pollUnsafe() === undefined);
		},
		rollbackTestThat: (ending: Ending) => {
			story.tell(`a rollback test writes an item and ${ending}`);
			return attempt(withTestTransaction(Effect.andThen(writeItem("temporary"), ends(ending))));
		},
		startRollbackTest: () => {
			story.tell("a rollback test asks for a connection");
			return Effect.gen(function* () {
				engine.waiting = yield* Effect.forkScoped(withTestTransaction(items), { startImmediately: true });
			});
		},
		writeItem: (value: string) => {
			story.tell(`the story writes the item "${value}"`);
			return writeItem(value);
		},
	}),
});

export const poolOccupied = wrappers.trait("pool", "every connection of the shared pool is taken", () => occupyPool);
