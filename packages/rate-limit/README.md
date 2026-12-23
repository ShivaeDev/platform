# @shivaedev/rate-limit

Give each user or operation a budget without writing another counter. One Effect admits a call or returns a typed `TooManyRequests` with the time it can be tried again. The counts live in the application's PostgreSQL database, so all its servers share them.

## One budget at the write boundary

Keep the policy next to the action it protects:

```ts
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";

const admitNote = rateLimit({ key: "notes:alice", per: 10, window: "1 minute" });
```

## Using it

### Count before the transaction

`rateLimit({ key, per, window })` takes the application's `SqlClient` from the environment and returns `void`. A window starts on the first call for a key. Up to `per` calls are admitted before it ends; later calls fail and do not extend it. Use one stable policy per key, and put the operation and the user in the key to keep their budgets separate. `per` must be a positive safe integer and `window` a finite positive Effect duration; an invalid policy dies with `RangeError`.

Call it before the operation's transaction:

```ts
yield* rateLimit({ key: `notes:${user.id}`, per: 10, window: "1 minute" });
yield* transact(writeNote);
```

An attempt then counts even when the operation fails. Inside a transaction a rollback would forget it, and a wrong password could be tried without end, so there `rateLimit` dies and names the key. The count is one statement that has given its connection back before the operation takes one, so a limited operation never holds two.

`countAttempt`, with the same options, joins an open transaction. Use it only where the rollback also takes back what was counted, such as an email that is queued in that transaction.

`forgetAttempts(key)` drops what was counted for a key, so its next call starts a new window. It may run inside a transaction.

### Handle a refusal

`TooManyRequests`, from `@shivaedev/errors/taxonomy.ts`, is an Effect Schema tagged error with `message`, `key` and `retryAt`, which is Unix epoch milliseconds. Declare this schema in a contract's rejections to preserve it across RPC. Refusals are immediate; the limiter does not sleep or queue callers.

When the database cannot count, the call fails with `SqlError` and nobody is admitted.

### The table

The host of `@shivaedev/server` creates `rate_limit_windows` with the application's migrations. It keeps one row per key, and each new window clears the rows whose window has ended. A database that is migrated without that host, such as one of a test kit, adds `rateLimitWindows` from `@shivaedev/rate-limit/rateLimitWindows.ts` to the `components` of its `migratePostgres`.

### Test a limit

Windows follow Effect's clock, so a story moves past one with `TestClock.adjust`.

### Install

```sh
pnpm add @shivaedev/rate-limit @shivaedev/errors @shivaedev/sql effect
```

`@shivaedev/sql` and its PostgreSQL driver peer supply the `SqlClient`. Applications depending on `@shivaedev/platform` reach the limiter through the framework hoist.
