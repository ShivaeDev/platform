import { Data, Effect, Option } from "effect";
import { SqlClient } from "effect/sql";

export class AdvisoryLockOutsideTransaction extends Data.TaggedError("AdvisoryLockOutsideTransaction") {}

export const advisoryXactLock = Effect.fn("Sql.advisoryXactLock")(function* (key: string) {
	const sql = yield* SqlClient.SqlClient;
	const transaction = yield* Effect.serviceOption(sql.transactionService);
	if (Option.isNone(transaction)) {
		return yield* new AdvisoryLockOutsideTransaction();
	}
	yield* sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
});
