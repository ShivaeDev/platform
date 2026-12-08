import { Duration, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { type WebhookReceipts, webhookReceipts } from "#server/webhookReceipts.ts";

const BATCH_SIZE = 1000;
const DEFAULT_RECEIPTS = webhookReceipts();

export interface WebhookReceiptRetentionOptions {
	readonly olderThan: Duration.Input;
	readonly receipts?: WebhookReceipts | undefined;
}

export function webhookReceiptRetention(options: WebhookReceiptRetentionOptions) {
	const age = Duration.toMillis(options.olderThan);
	const schedule = defineSchedule({ cron: "23 4 * * *", name: "webhook-receipts-retention" });
	const deleteBatch = Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const table = sql((options.receipts ?? DEFAULT_RECEIPTS).table);
		// received_at is stamped by PostgreSQL's now(), so the cutoff uses the same clock. Skipping locked rows leaves a receipt that
		// a delivery is still writing to that delivery, and a later batch.
		const deleted = yield* sql`delete from ${table} where (source, delivery_id) in (
			select source, delivery_id from ${table}
			where received_at < now() - ${age} * interval '1 millisecond'
			order by received_at limit ${BATCH_SIZE} for update skip locked
		) returning delivery_id`;
		return deleted.length;
	});
	// Each batch commits on its own, so a long backlog never holds one transaction's locks on the whole table.
	return schedule.run(deleteBatch.pipe(Effect.repeat({ while: (deleted) => deleted === BATCH_SIZE }), Effect.asVoid));
}
