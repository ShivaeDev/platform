---
"@shivaedev/agent": minor
"@shivaedev/jobs": minor
"@shivaedev/sql": minor
"@shivaedev/server": minor
"@shivaedev/test-sql": minor
"@shivaedev/react": minor
"@shivaedev/test-story": minor
"@shivaedev/webhooks": minor
---

### Breaking

- `@shivaedev/agent`: `makeRunRegistry` no longer takes `capacity` or `timeToLive`. Delete them; the registry keeps at most 10,000 attempts, evicting the oldest, for 24 hours after each attempt's latest set.
- `@shivaedev/agent`: the `RunRetention` type is gone from `@shivaedev/agent/runRegistry.ts`. Delete its imports.
- `@shivaedev/jobs`: `ScheduleOptions` no longer takes `precision`. Delete `schedule: { precision: "second" }`; pg-boss sends at most one job a minute for a schedule, even when its cron expression has a seconds field.
- `@shivaedev/sql`: `postgresLayer`'s options no longer take `connectRetrySchedule` or `acquireTimeout`. Delete them; the pool does not retry a refused connection, and a checkout has no acquisition deadline, as native `PgPool` does without them.
- `@shivaedev/sql`: `postgresLayer`'s options and `SqlNameTransforms` no longer take `transformJson`. Delete it; a `postgresLayer` client renames columns only, also with name transforms of its own, so the keys inside a `json` or `jsonb` value and a `sql.json(...)` fragment are stored and read back as written. `clientOptions` still sets native PgClient's `transformJson: false`, so `PgClient.layer(clientOptions(...))` keeps those keys too.
- `@shivaedev/server`: `config` on `appHost` and `appDatabase` no longer takes `connectRetrySchedule`, `acquireTimeout` or `transformJson`. Delete them; the fixed values are those of sql's `postgresLayer` above.
- `@shivaedev/test-sql`: the PostgreSQL test options no longer take `connectRetrySchedule`, `acquireTimeout` or `transformJson`. Delete them; the fixed values are those of sql's `postgresLayer` above.
- `@shivaedev/react`: `SessionApp` and `sessionRouter` no longer take `signIn`. Delete the `signIn` prop or option and serve the sign-in route at `/sign-in`, where the signed-out redirect sends visitors and where a new session continues to `returnTo`. `useSignOut` already takes no options: delete any `{ signIn }` argument still passed to it.
- `@shivaedev/test-story`: `screenDriver` no longer takes `history`. Delete it; `navigatedAway` waits for the document's location only. To check where a router on a memory history went, read that history's location in the kit after `settle()`.
- `@shivaedev/test-story`: `@shivaedev/test-story/server/screenNavigation.ts` no longer exports `ScreenHistory` or `screenLocations`, and `screenNavigation` no longer takes a `history` argument. Delete those imports and the argument.
- `@shivaedev/webhooks`: `webhookReceiptRetention` no longer takes `name`, `cron` or `batchSize`. Delete them; the schedule is always `webhook-receipts-retention`, daily at 04:23 UTC, and it deletes in batches of 1000.
- `@shivaedev/webhooks`: `@shivaedev/webhooks/server/ReceiptBatchSize.ts` is gone with `batchSize`. Delete its imports; no batch size is configurable.
- `@shivaedev/webhooks`: `webhookRoute` no longer takes `receiptsSchema`, `webhookReceiptRetention` no longer takes `schema`, and `webhookReceipts` no longer takes `{ schema }`. Delete them and provide the schema once around the host with `Layer.succeed(WebhookReceiptsSchema, schema)` from `@shivaedev/webhooks/server/WebhookReceiptsSchema.ts`; the component, the route and `webhookReceiptRetention` read it. The component's name is always `webhook-receipts`.
- `@shivaedev/webhooks`: `webhookRoute` no longer takes `maxBodySize`. Delete it; the route reads bodies up to the host's `maxBodySize`.
