import { Effect, Option } from "effect";
import { SqlClient } from "effect/sql";

export const advisoryXactLock = Effect.fn("Sql.advisoryXactLock")(function* (key: string) {
	const sql = yield* SqlClient.SqlClient;
	const transaction = yield* Effect.serviceOption(sql.transactionService);
	if (Option.isNone(transaction)) {
		return yield* Effect.die(new Error("advisoryXactLock needs a transaction, which holds the lock until it ends: run it inside transact()"));
	}
	yield* sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
});
