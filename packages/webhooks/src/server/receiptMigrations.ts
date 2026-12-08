import { Migrator } from "effect/sql";
import createReceipts from "#server/migrations/0001_create_receipts.ts";
import receiptJobIds from "#server/migrations/0002_receipt_job_ids.ts";
import receivedAtIndex from "#server/migrations/0003_receipt_received_at_index.ts";
import { inReceiptsSchema } from "#server/WebhookReceiptsSchema.ts";

export function receiptMigrations(schema?: string) {
	return {
		loader: Migrator.fromRecord({
			"0001_create_receipts": createReceipts(schema),
			"0002_receipt_job_ids": receiptJobIds(schema),
			"0003_receipt_received_at_index": receivedAtIndex(schema),
		}),
		lockTimeout: "5 seconds",
		table: inReceiptsSchema(schema, "webhook_receipts_migrations"),
	} as const;
}
