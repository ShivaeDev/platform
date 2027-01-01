# @shivaedev/sql

Reads and writes PostgreSQL tables from Effect. You describe a table once as a model and get a repository for it: typed reads, writes and filters. Every write also tells the open queries that show the row to run again, once it is really in the database.

```ts
import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";

export class Book extends Model.Class<Book>("Book")({
	addedAt: Model.DateTimeInsertFromDate,
	id: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
	isbn: Schema.String,
	note: Schema.NullOr(Schema.String),
	pages: Schema.Int,
	title: Schema.String,
	updatedAt: Model.DateTimeUpdateFromDate,
}) {}

export const Books = defineRepository(Book, { conflictColumns: ["isbn"], table: "books" });

export const addMomo = Effect.fn("Library.addMomo")(function* () {
	const books = yield* Books;
	yield* books.insert({ isbn: "978-3", note: null, pages: 304, title: "Momo" });
	return yield* books.findMany({ select: ["title", "pages"], where: { pages: { gte: 300 } } });
});
```

Provide `Books.layer` once, in an app as `services` of the module that owns the table. The table itself comes from a [migration](#change-the-database), because a model neither creates nor changes it.

## Describe a table

An `id` as above is made by the database, so an insert leaves it out. The two times are filled in for you, the second one at every change. When something else names a row, say `idColumn` with the columns of the primary key in the database: `idColumn: "isbn"`, `idColumn: "userId"` for the settings of a person, or `idColumn: ["userId", "bookId"]` for their favourites. The field `addedAt` is the column `added_at`; names inside a JSON value and in SQL that you write stay as they are.

- Money, numbers beyond 2⁵³, days without a time, lists and JSON need [a schema of their own](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/columns.md).
- A password, a token or another secret is a [private field](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/private-fields.md).
- A table that has a [collection](https://github.com/ShivaeDev/platform/tree/main/packages/changes#readme) gives it in place of its name: `table: books`.
- A table that people read by a column, such as the notes of a list, marks it as a [bucket](https://github.com/ShivaeDev/platform/tree/main/packages/changes#let-a-list-refresh-by-itself). Otherwise every open list runs again for every note that anybody writes.

## Read rows

```ts
const momo = yield* books.findById(1); // fails with NoSuchElementError when there is none
const lent = yield* books.findById(2).pipe(Effect.catchNoSuchElement); // an Option; a failed read still fails
const byIsbn = yield* books.findOne({ where: { isbn: "978-3" } }); // an Option
const longest = yield* books.findMany({
	limit: 20,
	orderBy: { direction: "desc", field: "pages" },
	where: { id: { in: [1, 5] }, note: { not: null }, pages: { gte: 300 } },
});
```

All entries in `where` must be true. `note: null` finds the rows without a note, and `{ not: null }` those with one. `not` takes nothing else: for every row but one, [write the SQL](#write-the-sql-yourself). An entry that may be `undefined` does not compile and is refused, because a lost value would find every row. For a filter that somebody may leave empty, leave the entry out: `where: { ...(tag === undefined ? {} : { tag }), userId }`.

`where` has no "or" and no joins; [write such a query yourself](#write-the-sql-yourself). For endless scrolling, the newest rows of each group and totals per group, see [long lists](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/long-lists.md).

## Write your own operation on a table

It is a function that asks for the repository, in a file of its own. Several tables that change together are several repositories in one function:

```ts
export const lend = Effect.fn("Library.lend")(function* (bookId: number, reader: string) {
	const books = yield* Books;
	const loans = yield* Loans;
	yield* books.findById(bookId);
	return yield* loans.insert({ bookId, reader });
}, transact());
```

The module that owns the tables provides them together: `services: Layer.mergeAll(Books.layer, Loans.layer)`. A forgotten one is an error that names it, such as `"table loans"`.

Anyone who has `Loans` can write to it. When every write must do something else as well, such as keep a total right, put the writes into a [service](https://github.com/ShivaeDev/platform/tree/main/packages/service#readme) and give its layer the repository with `Layer.provide(Loans.layer)` in place of the module. Writing past the service then does not compile.

## Say whose rows you mean

Most tables hold rows that are somebody's. Mark the column that says whose, and every read, change and delete has to name it:

```ts
import { owner } from "@shivaedev/sql/owner.ts";
import { sharedWith } from "@shivaedev/sql/sharedWith.ts";

class Reminder extends Model.Class<Reminder>("Reminder")({
	dueAt: Schema.DateTimeUtcFromDate,
	id: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
	text: Schema.String,
	userId: owner(Schema.String),
}) {}

class ShelfBook extends Model.Class<ShelfBook>("ShelfBook")({
	familyId: sharedWith(Schema.Int),
	id: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
	title: Schema.String,
}) {}
```

```ts
yield* reminders.findMany({ where: { userId } });
const reminder = yield* reminders.findById({ id, userId });
yield* reminders.delete({ id, userId });
yield* shelf.update({ familyId, id, title }, { columns: ["title"], onMissing: "fail" });
```

Leave the person or the family out, and it does not compile. `{ id, userId }` finds nothing when the reminder is somebody else's. **That it is the right person is up to you:** take the id from `SessionUser`, or a family from the membership of that person, and never from what the browser sent.

| The row                                                                                      | Mark                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| is one person's                                                                              | `owner` on their user id, at most one in a table. The row is in [the copy of their data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md) and goes with their account |
| is shared by a list, a family or a team                                                      | `sharedWith` on that id. Whoever added the row is only something to show, so that column gets no mark                                                                                                         |
| is one person's, and a coach or everybody in the group may see every row of theirs           | both, with `owner(..., { groupLosesIt: true })`. A list or a delete then names either of them, `findById` and `update` name the owner                                                                         |
| is one person's, and the group may see only some, such as a surprise planned for one of them | `owner` alone, on whoever planned it. To show the rows of several people whom you checked, write `userId: { in: others }`, and leave out what the reader may not see yourself                                 |
| is nobody's, such as a price list                                                            | none                                                                                                                                                                                                          |

**A table with both marks loses the row when the person deletes their account.** That is right for a membership, a vote or a note of one's own. It is wrong for a loan that is still out or an expense that the others share: mark only the group there, and make the person's column `Schema.NullOr` in the model and `on delete set null` without `not null` in the migration. Point that column at the person and not at their membership, because the membership goes too. If an empty column already means something, such as "for everybody", keep that in a column of its own.

**Nothing tells you that a mark is missing.** So ask about each id in a new model:

- A group's id: does the row belong to the group, or may everybody in it see the row? Then `sharedWith`. Where only some of them may read it, such as the treasurer, mark the group all the same and check the role in the query.
- A person's id: does the row go with their account? Then `owner`. If not, make the column nullable.

A job that got only an id, a page for the people who run the app, or a public page means everybody, and says so with `anyone` from `@shivaedev/sql/anyone.ts`:

```ts
const due = yield* reminders.findMany({ where: { dueAt: { lte: now }, userId: anyone } });
```

**Never read with `anyone` for an id that came from a browser,** unless the next line checks who may see the row. `findById` and `update` do not take it: a job reads the row with `findOne` first, and then knows whose it is. In [your own SQL](#write-the-sql-yourself), name the column or write `where ${anyone}`.

An `update` looks for the row at its owner, so it cannot give the row to somebody else. Write that as SQL that names both, and [announce it](https://github.com/ShivaeDev/platform/tree/main/packages/changes#announce-a-write-that-a-repository-does-not-see): `` sql`update shelf set family_id = ${to} where id = ${id} and family_id = ${from}` ``.

## Save, change and delete

```ts
yield* books.insertMany(imported); // all of them or none
yield* books.update({ id: momo.id, pages: 320 }, { columns: ["pages"] });
yield* books.delete(momo.id);
yield* books.delete({ note: "lost" });
```

Without `columns` an update takes the whole row and writes all of it, also what somebody else has changed since you read it.

When the row is gone, `update` stops with a defect, as for a bug. With `onMissing: "fail"` it fails with `NoSuchElementError`, which you can answer. `updateVoid` and `delete` do nothing then.

For something that people make over weeks and lose in one tap, a delete can be [taken back for 30 days](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/recently-deleted.md).

## Save several things together

`transact` makes everything inside it happen, or nothing, whatever fails or interrupts it:

```ts
import { Data, Effect } from "effect";
import { mapSqlError } from "@shivaedev/sql/mapSqlError.ts";
import { transact } from "@shivaedev/sql/transact.ts";

export class IsbnTaken extends Data.TaggedError("IsbnTaken") {}

const onSqlError = mapSqlError({
	constraints: { "books_isbn_key": () => new IsbnTaken() },
	fallback: (error) => error,
});

export const lendNewBook = Effect.fn("Library.lendNewBook")(function* (book: (typeof Book.insert)["~type.make.in"], reader: string) {
	const { id } = yield* (yield* Books).insert(book);
	yield* (yield* Loans).insert({ bookId: id, reader });
	return id;
}, transact({ onSqlError }));
```

`transact()` without options leaves a `SqlError` as it is. `mapSqlError` turns a rule of the database, such as a name that is taken, into an error of your own, by the name of the constraint in your migration. Let `fallback` return the error itself: an app then tells people to try again when the connection was lost, and reports everything else as a bug.

When two people press at the same moment and PostgreSQL refuses one of them, `transact` undoes that one and runs everything inside once more. So **send mails, call other services and start work after the transaction, not in it.** They cannot be taken back when it fails, and would happen twice when it runs again. A [job](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme) queued inside is safe, because it is a row like the others.

Use `transact` inside another one too, and never `sql.withTransaction`: a repository refuses to write in a transaction that it cannot see the end of.

**Read the row that you decide by inside the transaction, with `findById` or `findOne`.** It waits for whoever is changing that row, and nobody changes it until you are done. So of two people who press "Cancel" in the same second, the second reads that it is cancelled. Outside a transaction, and with `findMany` or `count`, both still read the old answer.

To let only one caller at a time do something, such as an import, take a lock from `@shivaedev/sql/advisoryXactLock.ts` inside the transaction. The next one waits until it ends:

```ts
yield* advisoryXactLock("import-books").pipe(Effect.andThen(importBooks), transact());
```

**Take one where a rule is about several rows,** such as "a club keeps one organiser". Two people who step down in the same second each still see the other, and `transact` alone lets both go. Take the lock first, then read, then decide, in every command that touches what the rule is about. [Share with a group](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/share-with-a-group.md#2-one-place-that-knows-the-group-of-whoever-asks) has an example.

## Save the same thing twice without harm

An import that runs again, or a button pressed twice, meets rows that exist. Two rows are "the same" when they have the same key. When something else makes them the same, such as the ISBN of a book whose `id` the database makes, say it with `conflictColumns`. Either way the database needs a unique constraint on exactly these columns, and the tests of your app name one that is missing. A book whose ISBN is `null` is the same as no other.

| The book               | is new                           | exists                                               |
| ---------------------- | -------------------------------- | ---------------------------------------------------- |
| `insert(book)`         | saved                            | fails with a `SqlError`                              |
| `insertOrIgnore(book)` | saved, `Option.some(row)`        | stays as it is, `Option.none()`                      |
| `insertOrFind(book)`   | saved, `{ row, inserted: true }` | stays as it is, `{ row, inserted: false }`           |
| `upsert(book, …)`      | saved, `{ row, inserted: true }` | gets the `updateColumns`, `{ row, inserted: false }` |

`upsertMany(books, …)` answers each row in the same way. A file that names one book twice fails, so take repeats out first.

`insertOrFind` is for a save that the browser sends again because it never heard the answer. Where the answer does not matter, `insertOrIgnore` is enough. `insertOrFind` finds the stored row by its key, so a table whose `conflictColumns` are not its key does not have it. Compare `row` with what was sent when the same id could arrive with another text.

If the row with this key belongs to another [owner](#say-whose-rows-you-mean), `insertOrFind` fails with `NoSuchElementError`, which a command has to answer, such as with `Effect.catchTag("NoSuchElementError", () => new NotFound())`, and `upsert` and `upsertMany` stop with a defect and save nothing. To let an upsert take over somebody else's row on purpose, such as a phone that a new person signs in on, add `updateWhere: { ownerId: anyone }`. Mark the owner of such a table with `owner(Schema.String, { device: true })`, and its rows go when the person gets a new password.

When messages can arrive in the wrong order, let an older one lose. `excluded` is the row that comes in:

```ts
yield* books.upsert(book, { updateColumns: ["pages", "updatedAt"], updateWhere: { updatedAt: { lt: { excluded: "updatedAt" } } } });
```

List the time in `updateColumns` only to keep the one that came in, as here. Otherwise the update stores the current one by itself. When the stored row is kept, you get `Option.none()`.

## Stop two people from overwriting each other

Alice and Bob open the same page, and both save. Without a version Alice's text is gone, and nobody is told. Give the table an integer column `version`, and the model this field:

```ts
version: Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int }),
```

```ts
yield* pages.update({ id, text, version }, { columns: ["text"] });
```

Nothing else turns it on: a whole number with this name that an insert leaves out counts the edits of its row. The version of a text in its history is a fact about the row instead: `Model.FieldExcept(["update"])(Schema.Int)`, or `Schema.Int` when it is part of the key. It is the number that Bob's screen loaded with the page. Alice's save has raised it, so his fails with `OptimisticConcurrencyError` and changes nothing. An [operation](https://github.com/ShivaeDev/platform/tree/main/packages/contract#write-a-command) that lets it through tells him so. The counting is done for you and starts at 0.

Such a table has no `insertMany`, `upsert` or `delete` with a filter, because they would write without looking at the version. Its `delete` takes the version too: `pages.delete(id, version)`. Its `update` has no `onMissing`, because a row that is gone fails with `OptimisticConcurrencyError` as well, with the `reason` `"missing"`. To clear old rows, [write the SQL](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/long-lists.md#delete-old-rows).

## Write the SQL yourself

For joins, sums and everything a repository does not do. `readSql` takes the schema of one row, runs your SQL and gives you the decoded rows:

```ts
import { Effect, Schema } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";

const Overdue = Schema.Struct({ reader: Schema.String, title: Book.fields.title, updatedAt: Book.fields.updatedAt });

export const overdue = Effect.fn("Library.overdue")(function* (since: Date) {
	return yield* readSql(Overdue)`
		select b.title, b.updated_at, l.reader from books b
		join loans l on l.book_id = b.id
		where l.lent_at < ${since}`;
});
```

Take the fields from the models, so that the types and the marks of secrets stay right. **`count(*)` and `sum` of whole numbers come back as a `bigint`, and `avg` and `numeric` as text,** so cast in the SQL, such as `count(*)::int`. With a `left join`, wrap each field of the joined table in `Schema.NullOr(…)`.

**A screen that shows this query does not refresh,** because nobody knows what it reads. Put in the key of what you filter by instead of the plain value, and it runs again whenever a loan of Alice's changes:

```ts
const rows = yield* readSql(Title)`
	select b.title from books b
	join loans l on l.book_id = b.id
	where l.reader = ${loans.bucket.reader("alice")}`;
```

`loans` is the [collection](https://github.com/ShivaeDev/platform/tree/main/packages/changes#readme) of the table. A write in SQL of your own uses the `sql` tag, and has to [announce](https://github.com/ShivaeDev/platform/tree/main/packages/changes#announce-a-write-that-a-repository-does-not-see) what it changed.

## Change the database

Every change is a file in the folder `migrations` beside the module's registration. Its number is the next one in the whole app, not in the module:

```ts
// src/modules/books/server/migrations/0004_add_shelf.ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table books add column shelf text`;
	yield* sql`create index books_shelf_idx on books (shelf)`;
});
```

The registration says `migrations: migrationsIn(import.meta.dirname)`, from `@shivaedev/server/migrationsIn.ts`, and finds the files itself. Columns are written as the table has them, `added_at` and not `addedAt`. Each `sql` holds one statement.

`pnpm migrate` runs the new ones, each once, and if one fails, all the new ones are undone. `pnpm dev` does it for you. A server never migrates by itself and does not start while one is missing, so a deployment runs `pnpm migrate` first.

**Never edit a migration that has run.** The databases that have it do not run it again, and nothing tells you that yours now looks different. Add another one.

**While a new version is deployed, the old one still works with the changed table.** Add columns that may be empty or have a default, and drop a column only in the release after the one that stopped using it.

[More on migrations](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/migrations.md): a longer script, and an index on a large table that is in use.

## Test it

Test against a real PostgreSQL with your own migrations, which [`@shivaedev/test-sql`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme) prepares. To see that a write reaches the screens, look at the screen.

## Connect from a script

The [server](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme) connects the app. A script connects itself:

```ts
const database = Layer.unwrap(Effect.map(Config.Redacted("DATABASE_URL"), (url) => postgresLayer(url, clientOptions({}))));
```

`clientOptions` is what turns `addedAt` into `added_at`. **The connection is not encrypted unless the URL says so.** Over the internet, end it with `?sslmode=verify-full`.

Tables with [buckets](https://github.com/ShivaeDev/platform/tree/main/packages/changes#let-a-list-refresh-by-itself) need PostgreSQL 18.
