# @shivaedev/rate-limit

Let a person do something ten times a minute and refuse the eleventh. The counts live in the app's PostgreSQL database, so all its servers share them.

```ts
import { command } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";

export const Create = command("create", {
	payload: NewNote,
	*run(input) {
		const { id } = yield* SessionUser;
		yield* rateLimit({ key: `notes:${id}`, per: 10, window: "1 minute" });
		return yield* saveNote(input);
	},
});
```

The first call for a `key` starts the minute. Ten calls get through before it ends, and a refused one does not make it longer. Put the action and the person into the key, so that each has a budget of its own.

## Count before the transaction

Call `rateLimit` before the work's transaction starts, as above. An attempt then counts even when the work fails. Inside a transaction a rollback would forget it, and somebody could try passwords without end, so there `rateLimit` crashes and names the key.

`countAttempt` takes the same options and joins an open transaction. Use it only where the rollback also takes back what you counted, such as an email that is queued in that transaction.

`forgetAttempts(key)` gives the whole budget back, such as after a password that was right.

## When it refuses

The call fails with `TooManyRequests` from [`@shivaedev/errors`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#choose-a-failure). The person reads "Too many attempts. Wait a moment and try again.", and `retryAt` says in milliseconds since 1970 when the next call gets through. When the database is away, nobody gets through.

## The table

The host of `@shivaedev/server` creates it. A database that is migrated without that host, such as one of a test kit, adds `rateLimitWindows` from `@shivaedev/rate-limit/rateLimitWindows.ts` to the `components` of its `migratePostgres`. Rows whose time is over are removed by themselves.

## Test it

Windows follow Effect's clock, so a story moves past one with `TestClock.adjust`.

## Install

An application on `@shivaedev/platform` already has it. Another one adds it with:

```sh
pnpm add @shivaedev/rate-limit @shivaedev/errors @shivaedev/sql effect
```
