# A channel of your own

Applications on PostgreSQL use `transact` and `invalidateOnCommit` from [`@shivaedev/sql`](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#save-several-things-together), which are built on this. Make a channel only for a store that SQL does not cover.

```ts
import { Effect } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { makeChannel } from "@shivaedev/changes/channel.ts";
import { invalidationKeys, type Key } from "@shivaedev/changes/keys.ts";

const boardChanges = makeChannel<Key, Reactivity.Reactivity>({
	name: "board",
	owner: Effect.succeed("board"),
	publish: (keys) => Effect.flatMap(Reactivity.Reactivity, (reactivity) => reactivity.invalidate(invalidationKeys(keys))),
});

const saved = boardChanges.record([cards.item("card-1")]);
```

`record` publishes at once, unless it runs inside a transaction of the same `owner`; then it waits for the commit. `owner` says whose transaction that is. Give two databases two owners: what one commits is published even when the other one rolls back.

The same string recorded twice is published once. For changes that are objects, give `key`, a function that returns what makes two of them the same.

## Connect a transaction

`within` wraps the function that runs a transaction:

```ts
const inTransaction = boardChanges.within(withFileTransaction);

const program = inTransaction(saveCard);
```

`withFileTransaction` takes the body and returns an Effect. The channel relies on three things:

- It runs the body once.
- It succeeds only after the commit. A function that wraps the body alone and commits later makes the channel announce data that may never arrive.
- A transaction inside a transaction undoes only its own part when it fails.

A caller that is interrupted during the commit still waits for its outcome, and a commit that worked is announced. If waiting for a connection should stay interruptible, wrap that part in `restore` from the second argument; the [SQL binding](https://github.com/ShivaeDev/platform/blob/main/packages/sql/src/transact.ts) shows how.

`beforeCommit` runs inside the transaction, just before it commits, with all its changes, and a failure there rolls everything back. SQL uses it to send its `NOTIFY` with the write.

What `beforeCommit` has already done must not happen twice, so give `publishCommitted` the rest: it runs after a commit in place of `publish`, which then only serves changes recorded outside a transaction.

Record while the body runs. A forked fiber that records after its transaction has ended dies with an error, so that no change is lost in silence.

When `publish` fails, the write is already committed. The channel logs the error and the caller gets its result, so retry inside `publish` if you want that.
