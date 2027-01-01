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

Ten calls get through at once, and after them one every six seconds. A refused call costs nothing. Put the action and the person into the key, so that each has a budget of its own.

## Limit people without an account

An operation for anybody has no person to put into the key. Take the address that the call comes from:

```ts
import { visitorAddress } from "@shivaedev/http/server/visitorAddress.ts";

yield* rateLimit({ key: `party.answer:${yield* visitorAddress}`, per: 20, window: "1 hour" });
```

A whole household or office has one address, so leave room for all of them. A single key for everybody, such as `"party.answer"`, would let one stranger use up the budget and lock the others out.

## Count before the transaction

Call `rateLimit` before the work's transaction starts, as above. An attempt then counts even when the work fails. Inside a transaction a rollback would forget it, and somebody could try passwords without end, so `rateLimit` refuses to run there.

`countAttempt` takes the same options and joins an open transaction. Use it only where the rollback also takes back what you counted, such as an email that is queued in that transaction.

`forgetAttempts(key)` gives the whole budget back, such as after a password that was right.

`rateLimit` returns `{ left }`, how many calls would still get through, for a page that shows it.

## When it refuses

The call fails with `TooManyRequests` from [`@shivaedev/errors`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#choose-a-failure). Its `retryAt` says in milliseconds since 1970 when the next call gets through. When the database is away, nobody gets through.

## The table

The host of `@shivaedev/server` creates it. A database that is migrated without that host, such as one of a test kit, adds `rateLimitWindows` from `@shivaedev/rate-limit/rateLimitWindows.ts` to the `components` of its `migratePostgres`.

## Test it

The budget follows Effect's clock, so a story gives it back with `TestClock.adjust`.

## Install

An application on `@shivaedev/platform` already has it. Another one adds it with:

```sh
pnpm add @shivaedev/rate-limit @shivaedev/errors @shivaedev/sql effect
```
