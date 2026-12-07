---
"@shivaedev/webhooks": patch
---

### Changed

- `webhookReceiptRetention` throws a schema error when `batchSize` is not a positive integer, instead of accepting a size that deletes nothing or fails in PostgreSQL.
