---
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/test-kits`: The GitHub fake no longer has its own `deliverWebhook`; it returns a `webhookSource` for the one `deliverWebhook` in `@shivaedev/test-kits/webhooks/deliver.ts`, which returns the native response and can send an unsigned delivery. Replace `provider.deliverWebhook(url, { body, event, deliveryId })` with `deliverWebhook({ url, source: provider.webhookSource, body, headers: { "x-github-delivery": deliveryId, "x-github-event": event } })`, pass `body` as a string, provide an `HttpClient`, and read `status` from the response.
