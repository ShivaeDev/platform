import { Duration, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { ReceiptBatchSize } from "#server/ReceiptBatchSize.ts";

export interface WebhookReceiptRetentionOptions {
	readonly batchSize?: number | undefined;
	readonly cron?: string | undefined;
	readonly name?: string | undefined;
	readonly olderThan: Duration.Input;
	readonly schema?: string | undefined;
}

export function webhookReceiptRetention(options: WebhookReceiptRetentionOptions) {
	const batchSize = Schema.decodeUnknownSync(ReceiptBatchSize)(options.batchSize ?? 1000);
	const age = Duration.toMillis(options.olderThan);
	const schedule = defineSchedule({
		cron: options.cron ?? "23 4 * * *",
		name: options.name ?? "webhook-receipts-retention",
	});
	const deleteBatch = Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const table = sql(options.schema === undefined ? "webhook_receipts" : `${options.schema}.webhook_receipts`);
		// received_at is stamped by PostgreSQL's now(), so the cutoff uses the same clock. Skipping locked rows leaves a receipt that
		// a delivery is still writing to that delivery, and a later batch.
		const deleted = yield* sql`delete from ${table} where (source, delivery_id) in (
			select source, delivery_id from ${table}
			where received_at < now() - ${age} * interval '1 millisecond'
			order by received_at limit ${batchSize} for update skip locked
		) returning delivery_id`;
		return deleted.length;
	});
	// Each batch commits on its own, so a long backlog never holds one transaction's locks on the whole table.
	return schedule.run(deleteBatch.pipe(Effect.repeat({ while: (deleted) => deleted === batchSize }), Effect.asVoid));
}
