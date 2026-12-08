---
"@shivaedev/jobs": minor
"@shivaedev/webhooks": minor
---

### Breaking

- `@shivaedev/jobs`: A schedule definition's `schedule` options no longer take `precision`. Delete the option; a schedule now always sends at most one job a minute, pg-boss's minute precision.
- `@shivaedev/webhooks`: `webhookReceiptRetention` no longer takes `name`, `cron` or `batchSize`. Delete them; the schedule is always `webhook-receipts-retention`, daily at 04:23 UTC, and deletes in batches of 1000 receipts.
