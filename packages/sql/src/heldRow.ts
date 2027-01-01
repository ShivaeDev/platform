import { Effect, Option } from "effect";
import { SqlClient } from "effect/sql";

// A transaction that reads one row decides by it and then writes, so whoever wants to change the row meanwhile waits.
// A new row that points at this one, such as a comment on it, does not wait.
export const heldRow = Effect.map(SqlClient.SqlClient, (sql) =>
	Effect.map(Effect.serviceOption(sql.transactionService), (transaction) => (Option.isSome(transaction) ? sql`for no key update` : sql``)),
);
