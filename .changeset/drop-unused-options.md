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
- `@shivaedev/jobs`: `ScheduleOptions` no longer takes `precision`. Delete `schedule: { precision: "second" }`; pg-boss sends at most one job a minute for a schedule, even when its cron expression has a seconds field.
- `@shivaedev/sql`: `postgresLayer`'s options no longer take `connectRetrySchedule` or `acquireTimeout`. Delete them; the pool does not retry a refused connection, and a checkout has no acquisition deadline, as native `PgPool` does without them.
- `@shivaedev/sql`: `postgresLayer`'s options, `SqlNameTransforms` and `clientOptions` no longer take `transformJson`. Delete it; the name transforms always rename columns only, so the keys inside a `json` or `jsonb` value and a `sql.json(...)` fragment are stored and read back as written. A client built without `clientOptions` but with its own name transforms no longer renames those keys either.
- `@shivaedev/server`: `config` on `appHost` and `appDatabase` no longer takes `connectRetrySchedule`, `acquireTimeout` or `transformJson`. Delete them; the fixed values are those of sql's `postgresLayer` above.
- `@shivaedev/test-sql`: the PostgreSQL test options no longer take `connectRetrySchedule`, `acquireTimeout` or `transformJson`. Delete them; the fixed values are those of sql's `postgresLayer` above.
- `@shivaedev/react`: `SessionApp` and `sessionRouter` no longer take `signIn`. Delete the `signIn` prop or option and serve the sign-in route at `/sign-in`, where the signed-out redirect sends visitors and where a new session continues to `returnTo`. `useSignOut` already takes no options: delete any `{ signIn }` argument still passed to it.
- `@shivaedev/test-story`: `screenDriver` no longer takes `history`. Delete it; `navigatedAway` waits for the document's location only. To check where a router on a memory history went, read that history's location in the kit after `settle()`.
- `@shivaedev/webhooks`: `webhookReceiptRetention` takes only `olderThan`. Delete `name`, `cron`, `batchSize` and `schema`; the schedule is always `webhook-receipts-retention`, daily at 04:23 UTC, it deletes in batches of 1000, and it deletes from the unqualified `webhook_receipts` table that PostgreSQL's search path selects.
