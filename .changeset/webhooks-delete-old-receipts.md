---
"@shivaedev/webhooks": minor
---

### Breaking

- The route deletes receipts older than 30 days itself, so `webhookReceiptRetention` and `server/receiptRetention.ts` are gone. Remove it from your jobs. An app that never had it no longer keeps every receipt forever.
