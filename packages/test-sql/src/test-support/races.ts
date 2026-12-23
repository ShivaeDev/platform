import { Effect, Fiber, Result } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { heldLock } from "#server/heldLock.ts";
import { observeUntil } from "#server/observeUntil.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { raceWithLock } from "#server/raceWithLock.ts";
import { waitForBlockedSessions } from "#server/waitForBlockedSessions.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { attempt, failureOf } from "#test/outcome.ts";
import { itemsDatabase, testDatabase, writeItem } from "#test/postgres.ts";

type Writes = "guarded" | "unguarded";

const POOL_SIZE = 5;

const lockItem = Effect.flatMap(SqlClient.SqlClient, (sql) => sql`select id from items where id = 1 for update`);

const itemValue = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const [row] = yield* sql<{ value: string }>`select value from items where id = 1`;
	return row?.value;
});

const waitingSessions = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`select pg_stat_clear_snapshot()`;
	const rows = yield* sql`select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`;
	return rows.length;
});

function untilWaiting(sessions: number, stableReads = 2) {
	return observeUntil(waitingSessions, (count) => count === sessions, `${sessions} sessions to wait on a lock`, { stableReads });
}

const strangerWaits = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const connection = yield* sql.reserve;
	yield* Effect.forkScoped(connection.executeRaw("select id from items where id = 1 for update", []));
	yield* untilWaiting(1);
});

const claimPlace = Effect.fnUntraced(function* (name: string, writes: Writes) {
	const sql = yield* SqlClient.SqlClient;
	if (writes === "unguarded" && (yield* itemValue) !== "seed") {
		return yield* Effect.fail("full");
	}
	const claimed =
		writes === "guarded"
			? yield* sql`update items set value = ${name} where id = 1 and value = 'seed' returning id`
			: yield* sql`update items set value = ${name} where id = 1 returning id`;
	return claimed.length > 0 ? name : yield* Effect.fail("full");
});

interface Race {
	claims: readonly string[];
	failures: readonly string[];
	stranger: boolean;
	waitingAtRelease: number;
}

const contender = Effect.fnUntraced(function* (race: Race, name: string, writes: Writes, failing?: string) {
	const sql = yield* SqlClient.SqlClient;
	// Charlie comes late, so a holder that does not wait for him lets go while he still watches the others.
	if (name === "charlie") {
		yield* untilWaiting(race.stranger ? 3 : 2, 6);
	}
	const place = yield* claimPlace(name, writes);
	if (name === failing) {
		yield* sql`select 1 / 0`;
	}
	return place;
});

const countAtRelease = Effect.fnUntraced(function* (race: Race) {
	race.waitingAtRelease = yield* Effect.orDie(waitingSessions);
});

const holdItem = Effect.fnUntraced(function* (race: Race) {
	yield* lockItem;
	if (race.stranger) {
		yield* strangerWaits;
	}
	yield* Effect.addFinalizer(() => countAtRelease(race));
});

export const races = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () =>
		Effect.succeed<Race>({
			claims: [],
			failures: [],
			stranger: false,
			waitingAtRelease: 0,
		}),
	inspect: (engine) => engine,
	layer: makePostgresTestLayer({ ...itemsDatabase, maxConnections: POOL_SIZE }),
	name: "races",
	runIf: testDatabase,
	stages: ["sessions"],
	verbs: (engine, story) => {
		const race = Effect.fnUntraced(function* (writes: Writes, failing?: string) {
			const sql = yield* SqlClient.SqlClient;
			const results = yield* raceWithLock({
				effects: ["alice", "bob", "charlie"].map((name) => sql.withTransaction(contender(engine, name, writes, failing))),
				lock: holdItem(engine),
			});
			engine.claims = results.filter(Result.isSuccess).map(({ success }) => success);
			engine.failures = results.filter(Result.isFailure).map(({ failure }) => failureOf(failure));
		});
		return {
			bobFailsInRace: () => {
				story.tell("alice, bob and charlie race with unguarded writes, and bob divides by zero before he commits");
				return race("unguarded", "bob");
			},
			bobTakesNoLock: () => {
				story.tell("alice updates the item while bob only selects 1, so bob never waits on the lock");
				return attempt(raceWithLock({ effects: [writeItem("alice"), Effect.flatMap(SqlClient.SqlClient, (sql) => sql`select 1`)], lock: lockItem }));
			},
			contenderReadsAfterCommit: () => {
				story.tell("a contender waits to read the item that the holder writes, and the holder commits");
				return Effect.map(raceWithLock({ effects: [Effect.andThen(lockItem, itemValue)], lock: writeItem("holder"), release: "commit" }), (results) =>
					results.filter(Result.isSuccess).map(({ success }) => success),
				);
			},
			holdsMissingTable: () => {
				story.tell("a story holds a table that does not exist");
				return attempt(Effect.flatMap(SqlClient.SqlClient, (sql) => heldLock(sql`lock table nothing`)));
			},
			itemValue: () => itemValue,
			race: (writes: Writes) => {
				story.tell(`alice, bob and charlie race for the last place with ${writes} writes`);
				return race(writes);
			},
			raceOnBusyPool: () => {
				story.tell("a race asks for its holder's connection, and its deadline of 100 milliseconds passes");
				return Effect.gen(function* () {
					const outcome = yield* Effect.forkScoped(attempt(raceWithLock({ effects: [lockItem], lock: lockItem, timeout: "100 millis" })));
					yield* untilTimer("100 millis");
					return yield* passes("100 millis", Fiber.join(outcome));
				});
			},
			raceResults: () => {
				story.tell("the story reads who claimed the place and which errors the others got");
				return Effect.sync(() => ({ claims: engine.claims, failures: engine.failures }));
			},
			raceTally: () => {
				story.tell("the story counts how many claimed the place and how many found it full");
				return Effect.sync(() => ({ claimed: engine.claims.length, full: engine.failures.filter((failure) => failure === "full").length }));
			},
			savesBehindLock: Effect.fnUntraced(function* (value: string) {
				story.tell(`the story holds the item, ${value} is saved, and PostgreSQL blocks the save`);
				const lock = yield* heldLock(lockItem);
				const save = yield* Effect.forkScoped(writeItem(value));
				yield* waitForBlockedSessions(lock.pid);
				return { release: Effect.andThen(lock.release, Fiber.join(save)) };
			}),
			waitingAtRelease: () => {
				story.tell("the story reads how many sessions waited when the holder let go");
				return Effect.sync(() => engine.waitingAtRelease);
			},
		};
	},
});

export const strangerQueues = races.trait("sessions", "a session outside the race queues on the lock first", (engine) => {
	engine.stranger = true;
});

export const poolOccupied = races.trait("sessions", "every connection of the pool is taken", () =>
	Effect.flatMap(SqlClient.SqlClient, (sql) => Effect.asVoid(Effect.replicateEffect(sql.reserve, POOL_SIZE))),
);
