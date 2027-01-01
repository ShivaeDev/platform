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

**With repositories from [`@shivaedev/sql`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#readme) you rarely name a key yourself.** They announce every row they write, and a query that reads through them listens on what it filters by. The rest of this page is for that set-up and for what a repository cannot see.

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

A query with `findMany({ where: { listId } })` now runs again when a note in that list is added, changed, deleted, or moved in or out, and stays quiet for every other list.

**A query that fixes neither an id nor a bucket runs again on every write to the table,** for everybody who has it open. That is so for a filter on another column, for a bucket with `anyone`, `null` or `{ not: null }`, and for a range. So give a table a bucket for each column by which people look at it. Buckets need PostgreSQL 18.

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

Name both sides of a move: the list that lost the note has to refresh too. A key reaches these queries:

| You announce              | Queries on that note | on that list         | on the whole table |
| ------------------------- | -------------------- | -------------------- | ------------------ |
| `notes.item(1)`           | yes                  | **no**               | yes                |
| `notes.bucket.listId(42)` | **no**               | yes                  | yes                |
| `notes.list`              | yes, and every other | yes, and every other | yes                |

So **name the bucket beside the row**, and take `notes.list` only after a bulk change whose rows you cannot name.

**Keep `transact()` around the write and its announcement.** Without it, a process that stops between the two has written something nobody hears of. Nothing is announced when the transaction rolls back.

An announcement says "read this again". It is not stored, so do not use it for work that must happen: that is a [job](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme).

## Name what a query reads

A query with SQL of its own reads with [`readSql`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#write-the-sql-yourself), which listens on every item or bucket key that stands in the SQL as a value. When no key fits there, name it one line before the statement:

```ts
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";

const Title = Schema.Struct({ title: Schema.String });

export const longTitles = Effect.fn("Notes.longTitles")(function* () {
	yield* recordRead([notes.list]);
	return yield* readSql(Title)`select title from notes where length(title) > 80`;
});
```

**Before, not after:** a write between the statement and a later `recordRead` would be missed, and the screen stays old. The same happens in a `REPEATABLE READ` or `SERIALIZABLE` transaction, whose later statements still see the data of the first one; there, give the query its keys in [`reads`](https://github.com/ShivaeDev/platform/tree/main/packages/contract#a-query-with-sql-of-its-own).

## When only time changes the answer

An invitation expires and a shop closes although nobody writes anything. Ask whether the moment is still ahead, and the open page changes when it comes:

```ts
import { isAhead } from "@shivaedev/changes/isAhead.ts";

export const Invitations = query("invitations", {
	*run() {
		const { id } = yield* Subject;
		const sent = yield* (yield* InvitationRows).findMany({ where: { sentBy: id } });
		return yield* Effect.filter(sent, ({ expiresAt }) => isAhead(expiresAt));
	},
});
```

**`now()` in SQL tells nobody,** so a page that asks it stays as it was. Where old rows pile up, keep a condition in SQL as well, so that you don't read them all.

- **What nobody may see yet stays out of the answer.** Return `null` for a surprise while its `revealAt` is ahead. A page that gets it and hides it has already given it away.
- **The command asks again.** A page without a connection still shows the code, so whatever accepts the invitation checks `isAhead(expiresAt)` itself.
- **Access can end by itself too.** A read policy or a rule for [acting for another person](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/acting-for-others.md) that asks `isAhead` closes the open page at that moment.

For "today" ask [`AccountClock`](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md#ask-which-day-it-is-for-them), which knows when the person's day ends.

## Tables with an id of several columns

Build the id with `compositeId` from `@shivaedev/changes/keys.ts`, with the values **in the order of the repository's `idColumn`**, or it matches nothing: `members.item(compositeId(["list-1", "alice"]))`.

## Test it

Look at the screen that should have changed. To check the keys themselves, [`expectPublished`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#published-change-keys) tells what a piece of code announced.

## Install

An application on `@shivaedev/platform` already has it. Another one runs `pnpm add @shivaedev/changes effect`. For data that does not live in PostgreSQL, such as files on disk, `makeChannel` from `@shivaedev/changes/channel.ts` announces after a commit of your own.
