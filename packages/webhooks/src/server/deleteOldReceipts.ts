import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// Each new delivery takes some old receipts with it, so the table stops growing without a job that an app could forget.
export const deleteOldReceipts = Effect.fn("Webhooks.deleteOldReceipts")(function* (receiptsTable: string) {
	const sql = yield* SqlClient.SqlClient;
	const table = sql(receiptsTable);
	yield* sql`delete from ${table} where (source, delivery_id) in (
		select source, delivery_id from ${table} where received_at < now() - interval '30 days'
		order by received_at limit 100 for update skip locked
	)`;
});
