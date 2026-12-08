# @shivaedev/changes

A cache or live view needs to hear about committed writes, but sending from inside a transaction can announce data that never lands. This package collects explicitly recorded changes at an Effect transaction boundary, so a rollback announces nothing and a commit publishes the distinct notifications once.

## Why you want this

A membership grant affects both its owner and its member. The write names both subjects; the transaction boundary waits until commit before telling readers to refresh:

```ts
yield* Effect.gen(function* () {
  yield* sql`insert into membership (owner, member) values (${owner}, ${member})`;
  yield* invalidateOnCommit({ memberships: [owner, member] });
}).pipe(transact());
```

`transact` and `invalidateOnCommit` come from `@shivaedev/sql`, which binds this package's channel to the native SQL transaction. Another write to the same member inside this transaction does not add a second notification. A nested transaction that rolls back contributes no notification, and a failed outer commit publishes nothing. Feature code describes what changed; the native transaction decides whether it happened.

## Using it

### How to think about it

A **channel** connects recorded changes to one publish function. A **transaction owner** identifies the database or client whose commit those changes belong to. A **transaction frame** is an ordered buffer for that owner's recorded changes: a root commit publishes the buffer, a nested commit merges it into its parent, and a rollback discards it.

Owners matter when a program uses more than one database or client. Owner B committing inside owner A's transaction publishes B's changes at B's commit, even if A later rolls back. Re-entering A inside B joins A's existing frame. A record follows the owner selected by its `owner` Effect, rather than whichever transaction is innermost in the program.

The channel owns notifications, not writes. Record descriptions of what needs refreshing beside the write that affects it. Choose a key that identifies notifications that can share one refresh; this boundary is for coalescing refresh work, rather than storing every business event.

### The SQL binding

Applications record changes through `@shivaedev/sql`: repository writes and `invalidateOnCommit` record, and `transact` is the transaction boundary. The [SQL guide](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#transactions-and-invalidation) covers its use, and its PostgreSQL binding delivers committed keys between processes. Start enclosing transactions with `transact`; a bare native transaction's commit cannot be observed by the channel, so the binding refuses to record inside one.

The rest of this section describes the channel that binding is built on, for work on the binding itself.

`makeChannel` from `@shivaedev/changes/channel.ts` takes a `name`, an `owner` Effect, an optional `key`, a `publish` function, an optional `beforeCommit` hook and an optional `unowned` guard. `record(changes)` deduplicates the supplied changes by the channel's key, and the transaction frame deduplicates across later records and committed nested frames. Keys retain their first-seen order. Without a frame, a record publishes immediately. The `unowned` guard runs before an unframed record or a root transaction frame opens; the SQL binding uses it to refuse a native transaction it did not start.

`within(native)(body)` wraps an Effect transaction combinator. Its native combinator must run the body once and return success only after the root commit or successful native nested outcome. Publication happens after the native transaction succeeds and before the wrapper returns. A typed failure, defect, body interruption or failed commit discards the root frame. A savepoint commit merges into its enclosing transaction; a nested rollback leaves the parent's own changes intact. When interruption arrives while commit is in flight, the boundary waits for the native outcome: a successful commit still publishes its changes, and the caller still sees the interruption.

The native adapter receives a second argument, a `TransactionBoundary`. Use its `restore` function around connection acquisition to let an interrupted caller stop waiting, while keeping commit and settlement protected. If the native combinator restores interruption around the entire transaction, register `boundary.committed` with its native after-commit hook so a commit that lands during interruption is announced before that interruption resumes. The SQL binding does this for outer transactions and keeps native savepoint settlement protected.

Record while the transaction body is still running. A record or a nested frame opened from work that outlives its settled frame dies instead of silently losing the changes. Concurrent records from Effects that inherit the same frame join that frame and publish together.

`beforeCommit` runs after a successful body, with the deduplicated changes from successful nested work, inside the native root transaction before it commits. Empty transactions and rolled-back bodies do not run it, and neither does an unframed record. A typed hook failure is passed to the native transaction and rolls back the write. The PostgreSQL binding uses it to send NOTIFY through the writing connection.

A failed publish function runs after the transaction's data has committed. The channel logs an Error with its cause, channel name and change count and preserves the committed result, for an Effect failure, a defect and a synchronous throw alike. Any retry policy belongs in the publish function.

`CommittedSink` and `Observer` are channel-specific `Context.Reference`s. `CommittedSink` optionally replaces the publish function for changes leaving a committed transaction; unframed records still use `publish`. The observer receives `Recorded`, `Published` and `Discarded` observations; `Published` names a publication attempt and is observed before the sink runs. A synchronous throw or Effect defect from the observer is logged without blocking delivery or changing the transaction's outcome. The SQL binding forwards these observations to its own `ChangeObserver`.

### Publish a command's changes

`CommandPublication` from `@shivaedev/changes/commandPublication.ts` is the public port for announcing a command's declared keys after its write commits. Its `publish(keys)` operation defaults to local Reactivity invalidation. The PostgreSQL `postgresChanges` Layer supplies a binding that buffers publication within an enclosing `transact` transaction, publishes only after commit and discards keys on rollback.

```ts
import { CommandPublication } from "@shivaedev/changes/commandPublication.ts";

const publication = yield* CommandPublication;
yield* publication.publish(["notes:1"]);
```

`publish(keys, sync)` also takes the command's sync token, a `SyncToken` from `@shivaedev/changes/syncToken.ts` holding the `client` that sent the command and that client's number for it. A publisher delivers the token behind the keys, including when there are none, so a live stream that passes it has already seen them. The default publisher hands it to `SyncDelivery` from the same module, a reference the host provides with the function that reaches its streams; without one the token is dropped.

```ts
import { CommandPublication } from "@shivaedev/changes/commandPublication.ts";
import { SyncDelivery } from "@shivaedev/changes/syncToken.ts";

const publication = yield* CommandPublication;
yield* publication.publish(["notes:1"], { client: "tab-a", id: 3 }).pipe(Effect.provideService(SyncDelivery, deliver));
```

Here `deliver` is the host's `(token) => Effect<void>`, such as the live server's `synced`.

Both `publish` and `recover` have `CommandPublicationError` in their typed failure channel; its `cause` preserves the Effect cause. A failed announcement does not undo a committed write. The command boundary handles publication failure separately from the write and can run `publication.recover`. The PostgreSQL binding resynchronizes local streams and broadcasts Resync to other hosts; the server's command publication in `@shivaedev/server` keeps the committed result even when publication or recovery fails, as its [command publication stories](https://github.com/ShivaeDev/platform/blob/main/packages/server/src/commandPublication.spec.ts) show.

### Record keys and buckets

`keys.ts` owns the shared dependency format for contract queries, committed writes and subscriptions. An item key identifies a record by id. A bucket identifies every row with a declared field value; a collection list key covers the whole collection.

```ts
import { Schema } from "effect";
import { collection, invalidationKeys } from "@shivaedev/changes/keys.ts";

const notes = collection("notes", Schema.Number, { userId: Schema.String, listId: Schema.Number });
const keys = [notes.item(1), notes.bucket.userId("alice"), notes.bucket.listId(42)];
const invalidations = invalidationKeys(keys);
```

Use `readKeys(keys)` to register dependencies with native Reactivity and `invalidationKeys(keys)` when announcing committed writes. A bucket changes when the writer names it; SQL repositories derive those names from model fields marked with `bucket`. Its value is typed by the declared field schema. A filtered list query still reads its entire bucket and reruns when any row there changes. Record changes also invalidate the collection list, while buckets remain explicit. Use `collectionInvalidationKeys(name)` to refresh all list, item and bucket readers of a collection when a bulk operation cannot name individual rows. Item and bucket dependencies include a collection wildcard for these refreshes; ordinary item and bucket invalidations remain precise. Server keys are shared across sessions; each subscriber’s read policy controls delivery. The channel can buffer these keys until commit just like any other change vocabulary.

A bucket can also span an ordered tuple of columns. Declare it in a fourth argument by name, list its columns in order, and build its key from one value per column:

```ts
const entries = collection("entries", Schema.Number, { ownerId: Schema.String }, { ownerDay: ["ownerId", "day"] });
const keys = [entries.bucket.ownerId("alice"), entries.bucket.ownerDay({ ownerId: "alice", day: 1 })];
```

Use a single-column bucket when readers filter by that one column, and a tuple bucket when they filter by several at once: a reader of alice's entries for day 1 listens on `ownerDay` and stays quiet when alice writes on day 2 or bob writes on day 1, while a reader of all of alice's entries listens on `ownerId`. A tuple key is an ordinary bucket key whose field is the tuple's name and whose value is `compositeId` of the values as strings in declared column order, so readers, writers and subscriptions handle it exactly like any other bucket. A tuple spans at least two columns and cannot reuse the name of a single-column bucket. A column that is also a single-column bucket keeps its declared value type; any other column takes a string or number, and both forms give the same key, so `day: 1` and `day: "1"` match a write of the number 1.

For composite SQL identities, use `compositeId(values)` with stored key values in the repository's `idColumn` order, then pass the resulting string to `collection(name, Schema.String).item(id)`. It encodes the values as a JSON array, with bigint components represented as decimal strings. Repository writes use the same encoder, so the subscriber and writer identify the same record. `recordKey(collection, id)` builds a raw record dependency for native Reactivity; typed item keys use it too. A tuple bucket key is typed `CompositeBucketKey`. An item key is typed `CompositeItemKey` when its id comes from `compositeId`, and an id spelled exactly as `compositeId` spells two or more values marks the key at runtime too. A single-column bucket key is typed `SingleColumnBucketKey`, and a numeric-id item key `SingleColumnItemKey`, so code that takes keys can tell from the type that they span one column; a string-id item key stays `ItemKey`. `isComposite(key)` from `@shivaedev/changes/compositeKeys.ts` reads that mark, which leaves the key's string unchanged. One value of one column cannot stand for such a key, so `@shivaedev/sql`'s `readSql` refuses it as a parameter.

`bucket(schema)` from `@shivaedev/changes/buckets.ts` declares a model field as a write bucket without changing its schema type or variants:

```ts
import { bucket } from "@shivaedev/changes/buckets.ts";

const listId = bucket(Schema.NumberFromString);
```

The SQL binding reads these declarations with `declaredBuckets(model.fields)` and decodes old and new stored values into the same identity values queries use. Bucket schemas decode to strings, numbers, null or undefined and require no services. Collection declarations reject other value types at compile time. `isBucketSchema(schema)` from `keys.ts` checks the decoded schema shape; `declaredBuckets` exposes that result as `supported` for each field. `decodeBucketValue(schema)` is the decoder `declaredBuckets` uses, which the SQL binding also applies to each column of a tuple bucket. Absent values contribute no key, and a tuple with any absent value contributes none. See the [SQL guide](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#transactions-and-invalidation) for repository writes and PostgreSQL requirements.

Query read policies belong to the contract. The query checks its session viewer before its record or bucket scope can become a subscription; a change key grants no read permission. See the [contract query guide](https://github.com/ShivaeDev/platform/blob/main/packages/contract/README.md#query-policies-record-keys-and-buckets).

### Record what a live read listens on

A read can name the keys it listens on from its own arguments, before it sends its statement. `recordRead(keys)` from `@shivaedev/changes/readRecorder.ts` passes them to the `ReadRecorder` in the current context. A live query subscription from `@shivaedev/contract` provides one around each run of a query and registers every recorded key with the host the moment it is recorded, next to the keys the query declares; outside a live run the default recorder does nothing.

```ts
import { recordRead } from "@shivaedev/changes/readRecorder.ts";

yield* recordRead([books.bucket.shelf(shelf)]);
const rows = yield* sql`select title from books where shelf = ${shelf}`;
```

Record the key before the statement it belongs to, never from the rows a statement returned. A key learned from an earlier statement, like `shelf` here, is recorded before the later statement that reads by it.

`recordRead(keys, { inferred: true })` marks keys a library worked out on the caller's behalf, as `@shivaedev/sql` repository reads and its `readSql` raw reads do. The contract subscription uses inferred keys only for a query that declares no keys of its own; keys recorded without the option always count.

Live query handlers read at READ COMMITTED, PostgreSQL's default, which statements and plain Effect SQL transactions keep. Each statement then takes its own snapshot when it starts, after the key recorded before it is registered. A commit to that key either lands before the snapshot, so the statement reads it, or after it, so its notification reaches the registered key and the query runs again. Under REPEATABLE READ or SERIALIZABLE a transaction keeps the snapshot of its first statement, so a commit landing between that statement and a later key's registration can be missed; such handlers keep their keys in the query's declared reads.

### Capture notifications in tests

```ts
import { makeCapture } from "@shivaedev/changes/capture.ts";
import { ChangeObserver } from "@shivaedev/sql/transact.ts";

const capture = yield* makeCapture<unknown>();
yield* grant("ada", "bob").pipe(Effect.provide(capture.layer(ChangeObserver)));

const recorded = yield* capture.recorded;
const attempted = yield* capture.attempted;
const discarded = yield* capture.discarded;
```

Here `grant` is the operation under test, such as the membership write above. Create a capture for each test, then provide its `layer(observer)` around the complete operation, including the transaction boundary. Each readout returns a snapshot of change batches in observation order. `recorded` contains the distinct changes from each record call; `attempted` contains the deduplicated changes passed to publication; `discarded` contains rolled-back changes, including rolled-back savepoints. Repeated record calls remain separate in `recorded` even when the transaction publishes their shared key once.

An attempt is observed before the sink runs, so `attempted` does not prove delivery. The Layer leaves the sink in place and forwards observations to the enclosing observer. Writes outside the Layer do not enter its readouts. Capture does not infer inserts from refresh keys: retain the write's returned ids when a story needs to identify created rows.

### API

Import from the module that defines the name; the package has no root entry.

| Module                                     | Names                                                                                                                                                                      |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@shivaedev/changes/channel.ts`            | `makeChannel`, `ChannelOptions`, `Channel`, `BeforeCommit`, `TransactionBoundary`                                                                                          |
| `@shivaedev/changes/capture.ts`            | `makeCapture`, `Capture`                                                                                                                                                   |
| `@shivaedev/changes/observe.ts`            | `Observation`, `Observer`                                                                                                                                                  |
| `@shivaedev/changes/publish.ts`            | `Publish`                                                                                                                                                                  |
| `@shivaedev/changes/keys.ts`               | `collection`, `collectionInvalidationKeys`, `compositeId`, `recordKey`, `readKeys`, `invalidationKeys`, `Key`, `ListKey`, `ItemKey`, `BucketKey`, `Collection`, `Identity` |
| `@shivaedev/changes/compositeKeys.ts`      | `isComposite`, `isCompositeId`, `CompositeItemKey`, `CompositeBucketKey`, `SingleColumnItemKey`, `SingleColumnBucketKey`, `CompositeId`, `Composite`                       |
| `@shivaedev/changes/buckets.ts`            | `bucket`, `declaredBuckets`, `decodeBucketValue`                                                                                                                           |
| `@shivaedev/changes/commandPublication.ts` | `CommandPublication`, `CommandPublisher`, `CommandPublicationError`                                                                                                        |
| `@shivaedev/changes/syncToken.ts`          | `SyncToken`, `SyncDelivery`                                                                                                                                                |
| `@shivaedev/changes/readRecorder.ts`       | `ReadRecorder`, `recordRead`                                                                                                                                               |

A `Channel` exposes `record` and `within`, and the scoped references `CommittedSink` and `Observer`.

`key` is optional; for string changes, omitting it deduplicates repeated strings. A custom key is useful when a change is a structured description of an affected subject.

### Install, setup and limits

```sh
pnpm add @shivaedev/changes effect
```

`effect` is a peer dependency, so the application's Effect version runs the channel. The package declares Node 24 or newer. Applications record through `@shivaedev/sql`, which also needs the native SQL driver and layer; neither the channel nor its installation creates a database connection or table.

- The channel is an in-process notification boundary. It has no persistent outbox, replay or cross-process transport; deployment delivery requires a separate design.
- Only explicitly recorded changes reach the channel. Trigger, cascade and raw SQL write discovery belongs to a binding or the application.
- A native adapter must observe the real commit outcome. Wrapping only the body of a transaction does not establish that outcome.
- Use a durable event design when every business event must be retained. A deduplicated notification is a request to refresh, not an event journal.
