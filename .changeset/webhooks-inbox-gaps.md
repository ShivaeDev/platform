---
"@shivaedev/webhooks": minor
---

### Added

- A mapping can return `new WebhookIgnored({ reason })` from `@shivaedev/webhooks/server/WebhookIgnored.ts` to ignore a delivery and tell the sender why: the route stores an ignored receipt and answers 200 `ignored: <reason>`, which the sender's delivery log shows.
- `webhookRoute({ maxBodySize })` takes an Effect `ByteSize` that replaces the host's `maxBodySize` for webhook bodies only, lower or higher. A body over it is answered with the same 413 problem, naming the route's limit, before it is read.
- `webhookReceiptRetention({ olderThan, schema?, batchSize?, cron?, name? })` from `@shivaedev/webhooks/server/receiptRetention.ts` is a scheduled worker for the jobs Layer that deletes receipts older than `olderThan` in batches (1000 by default), daily at 04:23 UTC by default, so applications no longer delete from `webhook_receipts` themselves.
- The `webhookReceipts()` component adds a `received_at` index to `webhook_receipts` for retention. Applying it builds the index on the existing table.

### Breaking

- `WebhookEvent.decode` now returns `WebhookMapping<R>`, which is `readonly WebhookJob<R>[] | WebhookIgnored`. Custom `decode` implementations need no change. Code that calls `event.decode(...)` directly and passes the result on as a job list checks `result instanceof WebhookIgnored` first.
