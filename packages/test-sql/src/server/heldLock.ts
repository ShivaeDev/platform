import { Deferred, Effect, Fiber, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";

// Runs the lock in a transaction of its own and leaves it open until release, or until the story ends.
export const heldLock = Effect.fn("PostgresTest.heldLock")(function* <E, R>(lock: Effect.Effect<unknown, E, R>) {
	const sql = yield* SqlClient.SqlClient;
	const held = yield* Deferred.make<number>();
	const released = yield* Deferred.make<void>();
	const backend = readSql(Schema.Struct({ pid: Schema.Number }))`select pg_backend_pid() as pid`;
	const holder = yield* lock.pipe(
		Effect.andThen(backend),
		Effect.flatMap(([row]) => Effect.fromNullishOr(row)),
		Effect.andThen((row) => Deferred.succeed(held, row.pid)),
		Effect.andThen(Deferred.await(released)),
		sql.withTransaction,
		Effect.forkScoped,
	);
	// A lock that fails is the story's failure, not a wait without end.
	const pid = yield* Effect.raceFirst(Deferred.await(held), Effect.andThen(Fiber.join(holder), Effect.never));
	return { pid, release: Effect.andThen(Deferred.succeed(released, undefined), Fiber.join(holder)) };
});
