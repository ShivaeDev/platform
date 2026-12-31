# Races and waiting

For someone whose story has several callers at once, or waits for something that PostgreSQL does without telling anyone. Both need [a database of their own](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md#real-commits-an-isolated-database).

## Two people act at once

`everyOrder` runs calls at the same time, holds each of their statements before it reaches PostgreSQL, and lets one go at a time. It repeats that until it has tried every order in which the statements can meet. A story fails when an order ends in a way that the same calls, one after the other, never do:

```ts
import { everyOrder } from "@shivaedev/test-sql/server/everyOrder.ts";

const outcomes = yield* everyOrder({
	given: resetPlaces,
	calls: [() => claimLastPlace("ada"), () => claimLastPlace("bea")],
	ending: () => namesWithPlace,
});
expect(outcomes).toStrictEqual([
	{ answers: ["has it", "full"], ending: ["ada"] },
	{ answers: ["full", "has it"], ending: ["bea"] },
]);
```

`claimLastPlace` is the application's operation, which fails with `"full"`. Were it to look for a free place first and take it in a second statement, the story would say:

```text
Calls that ran at once ended as they never do one after the other.
at once: {"answers":["has it","has it"],"ending":["ada"]}
one after the other: {"answers":["has it","full"],"ending":["ada"]}
one after the other: {"answers":["full","has it"],"ending":["bea"]}
This order of their statements led there:
  call 1: select name from places where id = 1
  call 2: select name from places where id = 1
  call 2: update places set name = $1 where id = 1
  call 1: update places set name = $1 where id = 1
```

- The calls may go to your app's server in the same story, such as `client["notes.edit"](...)`. Statements of anything else, such as a worker, pass as usual.
- `given` runs before every order, often 5 to 20 times for two calls, so let it prepare only what the calls need. What it returns goes to the calls and to `ending`.
- Answers and endings are compared as they are. Leave out ids and times that differ each time. When it does not matter which refusal somebody gets, let the call answer with one word for all of them.
- A failed call answers with the `_tag` of its error.
- The story's clock may stand still. A call that waits for it, or for anything but PostgreSQL, ends the story with `CallStuck`.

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
