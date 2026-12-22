# @shivaedev/changes

The names by which a write says what it changed and a live query says what it reads. When the two match, everybody who looks at that data sees it change, and only after the write is really in the database.

```ts
import { Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";

export const notes = collection("notes", Schema.Number, { listId: Schema.Number });

notes.item(1); // one note
notes.bucket.listId(42); // every note in list 42
notes.list; // all notes
```

A `collection` is a table and its id, and a **bucket** is a column by which people read it: "the notes in this list", "my entries".

**With repositories from [`@shivaedev/sql`](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#transactions-and-invalidation) you rarely name a key yourself.** They announce every row they write, and a query that reads through them listens on what it filters by. The rest of this page is for that set-up and for what a repository cannot see.

## Let a list refresh by itself

Mark the column in the model, and give the repository the collection:

```ts
import { Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

class Note extends Model.Class<Note>("Note")({
	id: Schema.Number,
	listId: bucket(Schema.Number),
	title: Schema.String,
}) {}

export const makeNotes = makeRepository(Note, { collection: notes });
```

A query with `findMany({ where: { listId } })` now runs again when a note in that list is added, changed, deleted, or moved in or out, and stays quiet for every other list. Without the bucket it would run again for every note anybody writes.

Buckets need PostgreSQL 18. A bucket column holds a string or a number and may be empty. Rows where it is empty are in no bucket, so a query for "notes without a list" listens on the whole table.

When people read by two columns at once, such as one person's entries of one day, name the pair in the collection:

```ts
export const entries = collection("entries", Schema.Number, { ownerId: Schema.String }, { ownerDay: ["ownerId", "day"] });

entries.bucket.ownerDay({ ownerId: "alice", day: 1 });
```

## Announce a write that a repository does not see

Raw SQL, a trigger and a cascade announce nothing. Say what changed beside the write:

```ts
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";

export const moveAll = Effect.fn("Notes.moveAll")(function* (from: number, to: number) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`update notes set list_id = ${to} where list_id = ${from}`;
	yield* invalidateOnCommit([notes.bucket.listId(from), notes.bucket.listId(to)]);
}, transact());
```

Name both sides of a move: the list that lost the note has to refresh too. An item key refreshes the queries on that row and on the whole table, but **not those on its bucket**, so name the bucket as well.

After a bulk change that touches rows you cannot name, `invalidateOnCommit(collectionInvalidationKeys("notes"))` from `keys.ts` refreshes every query on the table.

**Keep `transact()` around the write and its announcement.** Without a transaction the announcement goes out at once, but a process that stops between the two has written something nobody hears of. A plain `sql.withTransaction` around it does not help either; `invalidateOnCommit` then stops with an error, because it cannot see that commit.

Nothing is announced when the transaction rolls back, and the same key twice is announced once.

An announcement says "read this again". It is not stored, and a server that is offline misses it, so do not use it for work that must happen: that is a [job](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme).

## Name what a query reads

A query that reads with raw SQL names its keys itself, one line before the statement:

```ts
import { recordRead } from "@shivaedev/changes/readRecorder.ts";

export const titles = Effect.fn("Notes.titles")(function* (listId: number) {
	const sql = yield* SqlClient.SqlClient;
	yield* recordRead([notes.bucket.listId(listId)]);
	return yield* sql`select title from notes where list_id = ${listId}`;
});
```

**Before, not after:** a write between the statement and a later `recordRead` would be missed, and the screen stays old. The same happens in a `REPEATABLE READ` or `SERIALIZABLE` transaction, whose later statements still see the data of the first one; there, give the query its keys in [`reads`](https://github.com/ShivaeDev/platform/blob/main/packages/contract/README.md#query-policies-record-keys-and-buckets).

When the key stands in the `where` anyway, [`readSql`](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#a-raw-read-names-its-key-at-its-parameter) does both in one.

A key gives nobody access. Who may read is decided by the query's read policy.

## Tables with an id of several columns

Build the id with `compositeId`, with the values in the order of the repository's `idColumn`:

```ts
import { collection, compositeId } from "@shivaedev/changes/keys.ts";

const members = collection("members", Schema.String);

members.item(compositeId(["list-1", "alice"]));
```

## See what was announced in a test

```ts
import { makeCapture } from "@shivaedev/changes/capture.ts";
import { ChangeObserver } from "@shivaedev/sql/transact.ts";

const capture = yield* makeCapture<unknown>();
yield* moveAll(1, 2).pipe(Effect.provide(capture.layer(ChangeObserver)));

const announced = yield* capture.attempted;
const rolledBack = yield* capture.discarded;
```

Each is a list with one entry per commit or rollback, holding its keys. For most stories it is better to look at the screen that should have changed.

## Use it without SQL

For data that does not live in PostgreSQL, such as files on disk, `makeChannel` gives you the same "after the commit, once, and not at all after a rollback". See [A channel of your own](https://github.com/ShivaeDev/platform/blob/main/packages/changes/docs/own-channel.md).

## Install

```sh
pnpm add @shivaedev/changes effect
```
