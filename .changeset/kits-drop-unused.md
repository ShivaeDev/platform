---
"@shivaedev/test": minor
"@shivaedev/test-kits": minor
"@shivaedev/test-sql": minor
"@shivaedev/webhooks": minor
---

### Breaking

- `@shivaedev/test-kits`: `mcpBearerToken` is gone with `@shivaedev/test-kits/mcp/adapters/bearerToken.ts`. Let the story sign the MCP client in through the application's own consent and token endpoints.
- `@shivaedev/test-kits`: `linkedWorkerSpans` is gone from `@shivaedev/test-kits/jobs/testing.ts`. Filter the recorded spans by `kind === "consumer"` and by a link with the sender's `spanId` and `traceId`.
- `@shivaedev/test-kits`: `hostProcess` no longer takes `beforeStart`, and `awaitHostStart` is gone from `@shivaedev/test-kits/host/processChild.ts`. Run the current host's `stop()` before the replacement's `hostProcess`.
- `@shivaedev/test-kits`: The type `ReleaseKey` is gone from `@shivaedev/test-kits/native/signedRelease.ts`. Write `Effect.Success<typeof releaseKey>`.
- `@shivaedev/webhooks`: `Receipt` is gone with `@shivaedev/webhooks/server/Receipt.ts`. Describe the columns of `webhook_receipts` that you read in a schema of your own.
- `@shivaedev/test`: The type `VitestTest` is gone from `@shivaedev/test/adapters/runVitest.ts`. Write `VitestRunResult["tests"][number]`.
- `@shivaedev/test-sql`: The type `PostgresColumn` is gone from `@shivaedev/test-sql/server/tableColumns.ts`. Write `{ readonly name: string; readonly type: string }`.
