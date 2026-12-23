import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { inReceiptsSchema } from "#server/WebhookReceiptsSchema.ts";

// Retention deletes the oldest receipts in batches, so each batch finds them through this index instead of scanning the table.
export default (schema?: string) =>
	Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const table = sql(inReceiptsSchema(schema, "webhook_receipts"));
		yield* sql`create index if not exists webhook_receipts_received_at on ${table} (received_at)`;
	});
