import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { inReceiptsSchema } from "#server/WebhookReceiptsSchema.ts";

// Each delivery deletes some of the oldest receipts and finds them through this index instead of scanning the table.
export default (schema?: string) =>
	Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const table = sql(inReceiptsSchema(schema, "webhook_receipts"));
		yield* sql`create index if not exists webhook_receipts_received_at on ${table} (received_at)`;
	});
