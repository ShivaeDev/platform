# Races and waiting

For someone whose story has several callers at once, or waits for something that PostgreSQL does without telling anyone. Both need [a database of their own](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md#real-commits-an-isolated-database).

## Let calls compete

Starting three calls together proves little, because the first may be done before the second begins. `raceWithLock` holds what they compete for, waits until PostgreSQL shows every call blocked behind it, and lets go:

```ts
import { raceWithLock } from "@shivaedev/test-sql/server/raceWithLock.ts";

const results = yield* raceWithLock({
	lock: sql`lock table items in share mode`,
	effects: [claimLastPlace(), claimLastPlace(), claimLastPlace()],
});
expect(results.filter(Result.isSuccess)).toHaveLength(1);
expect(results.filter(Result.isFailure).map((result) => result.failure)).toStrictEqual(["full", "full"]);
```

`claimLastPlace` is the application's guarded write, which fails with `"full"`. The results come in the order of the calls, each with its typed failure.

- Use it outside a transaction, with a pool of at least one connection more than there are calls. The default pool has two, so the three calls above need `maxConnections: 4` on `makePostgresTestLayer`. In a smaller pool they end in `NeverSettled`.
- `release: "commit"` keeps what `lock` wrote, for calls that must see it. Otherwise it rolls back.
- In a story whose clock is controlled, pass `clock: "test"`.
- When the calls run elsewhere, such as in an HTTP server, their statements cannot be recognised. Pass `count: "every blocked session"`, which counts whoever waits, and keep others out of that database.

`FinishedBeforeBlocking` means that a call never waited for the lock: it does not take it, or `lock` is the wrong one. `NeverSettled` means that a call neither finished nor blocked within five seconds, or within the `timeout` you gave.

## Hold a lock while the story goes on

`heldLock` runs your statement in a transaction of its own and leaves it open, so that a save stays on its way while the story looks at the screen:

```ts
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { waitForBlockedSessions } from "@shivaedev/test-sql/server/waitForBlockedSessions.ts";

const lock = yield* heldLock(sql`lock table items in exclusive mode`);
yield* alice.saves("Milk");
yield* waitForBlockedSessions(lock.pid);
expect(yield* alice.page()).toBe("Saving");
yield* lock.release;
```

`waitForBlockedSessions` waits until somebody is blocked behind the session with that number. `release` commits, and the end of the story lets go of a lock that nobody released.

## Wait for PostgreSQL state that sends no notification

A session that ends, or a backend that starts to wait, sends no signal. `observeUntil` is the one poll for such state, and only for that; everywhere else, wait for the engine's own signal:

```ts
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";

const sessions = sql<{ count: number }>`select count(*)::int as count from pg_stat_activity
	where application_name = ${applicationName}`.pipe(Effect.map(([row]) => row?.count ?? 0));
yield* observeUntil(sessions, (count) => count === 0, "the app's sessions to close");
```

It reads every 25 milliseconds, wants the condition to hold twice in a row (`stableReads`), and fails with `NeverSettled` after five seconds (`within`), naming the last value it read. With `clock: "test"` it moves the story's clock between reads.
