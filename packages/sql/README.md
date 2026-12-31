# @shivaedev/sql

Reads and writes PostgreSQL tables from Effect. You describe a table once as a model, and get back a repository: typed reads, writes and filters for that table. Every write also tells the queries that show the row to run again, once it is really in the database.

This file runs as it is, against any empty database whose address is in `DATABASE_URL`:

```ts
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Config, Effect, Layer, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

class Book extends Model.Class<Book>("Book")({
	id: Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int }),
	title: Schema.String,
	pages: Schema.Int,
	addedAt: Model.DateTimeInsertFromDate,
}) {}

const program = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table if not exists books (
		id integer generated always as identity primary key,
		title text not null,
		pages integer not null,
		added_at timestamptz not null
	)`;

	const books = yield* makeRepository(Book, { tableName: "books" });
	const momo = yield* books.insert({ title: "Momo", pages: 304 });
	yield* books.update({ ...momo, pages: 320 });

	const long = yield* books.findMany({ where: { pages: { gte: 300 } }, select: ["title", "pages"] });
	yield* Effect.log(long); // [ { title: 'Momo', pages: 320 } ]
});

const database = Layer.unwrap(Effect.map(Config.Redacted("DATABASE_URL"), (url) => postgresLayer(url, clientOptions({}))));

NodeRuntime.runMain(program.pipe(Effect.provide(database)));
```

In an app you write neither the connection nor the `create table`: [server](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme) connects, and the table comes from a [migration](#change-the-database).

## Describe a table

The books on this page have a few more columns:

```ts
import { Schema } from "effect";
import { Model } from "effect/schema";
import { jsonb } from "@shivaedev/sql/jsonb.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

const Details = Schema.Struct({ language: Schema.String, tags: Schema.Array(Schema.String) });

export class Book extends Model.Class<Book>("Book")({
	id: Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int }),
	isbn: Schema.String,
	title: Schema.String,
	pages: Schema.Int,
	note: Schema.NullOr(Schema.String),
	details: Model.Field({ select: jsonb(Details), insert: jsonb(Details), update: jsonb(Details), json: Details }),
	addedAt: Model.DateTimeInsertFromDate,
	updatedAt: Model.DateTimeUpdateFromDate,
}) {}

export const makeBooks = makeRepository(Book, { tableName: "books", conflictColumns: ["isbn"] });
```

| You write                                    | You get                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `title: Schema.String`                       | A column you give on insert and may change                                                  |
| `note: Schema.NullOr(…)`                     | A column that may be empty                                                                  |
| `id: Model.Field({ select, update, json })`  | An id that the database makes. You leave it out on insert and get it back with the row      |
| `addedAt: Model.DateTimeInsertFromDate`      | The time of the insert, filled in for you                                                   |
| `updatedAt: Model.DateTimeUpdateFromDate`    | The time of the last change, filled in for you                                              |
| `details: Model.Field({ select: jsonb(…) })` | A `jsonb` column whose content is checked and typed                                         |
| `idColumn: ["shelf", "position"]`            | A table whose key has several columns. `findById` and `delete` then take all of them        |
| `addedAt` in the model                       | The column `added_at`. Names inside a JSON value and in SQL that you write stay as they are |

A model does not create or change its table. Prices, numbers beyond 2⁵³, days without a time and the difference between `json` and `jsonb` are on the [page about columns](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/columns.md). Passwords and tokens are on the [page about private fields](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/private-fields.md).

## Read rows

```ts
const books = yield* makeBooks;

const momo = yield* books.findById(1); // fails with NoSuchElementError when there is none
const lent = yield* books.findById(2).pipe(Effect.catchNoSuchElement); // an Option; a failed read still fails
const byIsbn = yield* books.findOne({ where: { isbn: "978-3" } }); // an Option
const torn = yield* books.count({ where: { note: "torn" } });
const longest = yield* books.findMany({
	where: { pages: { gte: 300 }, note: null },
	select: ["id", "title"],
	orderBy: { field: "pages", direction: "desc" },
	limit: 20,
});
```

Without `select` you get the whole row, and without `limit` every row. Several entries in `where` must all be true:

| You write                          | You get the books                                                        |
| ---------------------------------- | ------------------------------------------------------------------------ |
| `{ note: "torn" }`                 | with exactly this note                                                   |
| `{ note: null }`                   | without a note                                                           |
| `{ note: { not: null } }`          | with any note                                                            |
| `{ note: undefined }`              | all of them, as if the entry were not there                              |
| `{ id: { in: [1, 5] } }`           | 1 and 5. An empty list finds nothing                                     |
| `{ pages: { gte: 100, lt: 300 } }` | with 100 to 299 pages. `gt` and `lte` exist too, also for dates and text |

`where` has no "or" and no joins; [write such a query yourself](#write-the-sql-yourself). For endless scrolling, the newest rows of each group and totals per group, see [long lists](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/long-lists.md).

## Say whose rows you mean

Most tables hold rows that are somebody's. Mark the column that says whose, and every read, change and delete has to name it:

```ts
import { sharedWith } from "@shivaedev/sql/sharedWith.ts";
import { owner } from "@shivaedev/sql/owner.ts";

class Reminder extends Model.Class<Reminder>("Reminder")({
	id: Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int }),
	userId: owner(Schema.String),
	text: Schema.String,
	dueAt: Schema.DateTimeUtcFromDate,
}) {}

class ShelfBook extends Model.Class<ShelfBook>("ShelfBook")({
	id: Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int }),
	familyId: sharedWith(Schema.Int),
	title: Schema.String,
}) {}
```

```ts
yield* reminders.findMany({ where: { userId } });
const reminder = yield* reminders.findById({ id, userId });
yield* reminders.delete({ id, userId });
yield* shelf.findMany({ where: { familyId } });
yield* shelf.update({ id, familyId, title }, { columns: ["title"], onMissing: "fail" });
```

Leave the person or the family out, and it does not compile. `{ id, userId }` finds nothing when the reminder is somebody else's, so an id from the browser alone reaches nobody's row. **That it is the right person is up to you:** take the id from `SessionUser`, or a family from the membership of that person, and never from what the browser sent.

| The row                                                                                      | Mark                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| is one person's                                                                              | `owner` on their user id, at most one in a table. The row is in [the copy of their data](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md) and goes with their account |
| is shared by a list, a family or a team                                                      | `sharedWith` on that id. Whoever added the row is only something to show, so that column gets no mark                                                                                                         |
| is one person's, and a coach or everybody in the group may see every row of theirs           | both. A list or a delete then names either of them, `findById` and `update` name the owner, and an `update` may change the group                                                                              |
| is one person's, and the group may see only some, such as a surprise planned for one of them | `owner` alone, on whoever planned it. To show the rows of several people whom you checked, write `userId: { in: others }`, and leave out what the reader may not see yourself                                 |
| is nobody's, such as a price list                                                            | none                                                                                                                                                                                                          |

**Nothing tells you that a mark is missing or one too many.** For each id in a new model, ask whether everybody behind it may see the row. If so, mark it.

A job that got only an id, a page for the people who run the app, or a public page means everybody, and says so:

```ts
import { anyone } from "@shivaedev/sql/anyone.ts";

const due = yield* reminders.findMany({ where: { userId: anyone, dueAt: { lte: now } } });
```

**Never read with `anyone` for an id that came from a browser,** unless the next line checks who may see the row. `findById` and `update` take the real owner and not `anyone`: a job reads the row with `findOne` first, and then knows whose it is. [Your own SQL](#write-the-sql-yourself) works the same way: name the column, or write `where ${anyone}`. Lint reports a statement that does neither. An `update` cannot give a row to another person, or to another group when the table has no owner, because it looks for the row there. Write that as SQL that names both, and [announce it](https://github.com/ShivaeDev/platform/tree/main/packages/changes#readme): `` sql`update shelf set family_id = ${to} where id = ${id} and family_id = ${from}` ``.

## Save, change and delete

```ts
const momo = yield* books.insert({ isbn: "978-3", title: "Momo", pages: 304, note: null, details: { language: "de", tags: [] } });
yield* books.insertMany(imported);

yield* books.update({ id: momo.id, pages: 320 }, { columns: ["pages"] });
yield* books.delete(momo.id);
yield* books.delete({ note: "lost" });
```

With `columns` the update writes only these columns. Without it you give the whole row. Every update sets `updatedAt` to now; to store another time, name it in `columns`. `insertMany` saves all rows or none, however long the list.

| The row is not there                 | What happens                                             |
| ------------------------------------ | -------------------------------------------------------- |
| `update(row)`                        | The program treats it as a bug and stops with a defect   |
| `update(row, { onMissing: "fail" })` | It fails with `NoSuchElementError`, which you can handle |
| `updateVoid(row)`, `delete(id)`      | Nothing                                                  |

`delete({ id: undefined, userId })` is refused, so an id that got lost on the way does not take everything the person has.

For something that people make over weeks and lose in one tap, a delete can be [taken back for 30 days](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/recently-deleted.md).

## Save several things together

`transact` makes everything inside it happen, or nothing:

```ts
import { Data, Effect } from "effect";
import { mapSqlError } from "@shivaedev/sql/mapSqlError.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { type Book, makeBooks } from "./Book.ts";
import { makeLoans } from "./Loan.ts";

export class IsbnTaken extends Data.TaggedError("IsbnTaken") {}

const onSqlError = mapSqlError({
	constraints: { "books_isbn_key": () => new IsbnTaken() },
	fallback: (error) => error,
});

export const lendNewBook = Effect.fn("Library.lendNewBook")(function* (book: (typeof Book.insert)["~type.make.in"], reader: string) {
	const { id } = yield* (yield* makeBooks).insert(book);
	yield* (yield* makeLoans).insert({ bookId: id, reader });
	return id;
}, transact({ onSqlError }));
```

If the loan cannot be saved, the book is gone again too. The same goes for any failure or interruption inside, not only those of the database. `transact()` without options leaves a `SqlError` as it is.

`mapSqlError` turns a rule of the database into an error of your own: "this name is taken", "this customer does not exist", "less than zero", "somebody has booked this time already". Its names are those of the constraints in your migration. Let `fallback` return the error itself, as here: an app then tells people to try again when the connection was lost, and reports everything else as a bug.

When two people press at the same moment, one of them can meet what the other just saved: a name that was free a moment ago, or a row that is gone. PostgreSQL refuses that transaction, or it finds nothing to update. `transact` then undoes it and runs everything inside once more, so the second person gets the answer they would have got a moment later. If that run fails too, `onSqlError` gets its error. An error of your own never causes a second run.

**Send mails, call other services and start work after the transaction, not in it.** They cannot be taken back when it fails, and would happen twice when it runs again. A [job](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme) queued inside is safe, because it is a row like the others.

A `transact` inside another one belongs to the outer one. If it fails and you catch that, only its own part is undone. Use it instead of `sql.withTransaction`: a repository refuses to write in a transaction that it cannot see the end of.

## Save the same thing twice without harm

An import that runs again, or a button pressed twice, meets rows that exist. `conflictColumns` says which columns make a row "the same"; they need a unique constraint in the database.

```ts
const added = yield* books.insertOrIgnore(book);
const { row, inserted } = yield* books.upsert(book, { updateColumns: ["title", "pages"] });
```

| The book               | is new                           | exists                                               |
| ---------------------- | -------------------------------- | ---------------------------------------------------- |
| `insert(book)`         | saved                            | fails with a `SqlError`                              |
| `insertOrIgnore(book)` | saved, `Option.some(row)`        | stays as it is, `Option.none()`                      |
| `insertOrFind(book)`   | saved, `{ row, inserted: true }` | stays as it is, `{ row, inserted: false }`           |
| `upsert(book, …)`      | saved, `{ row, inserted: true }` | gets the `updateColumns`, `{ row, inserted: false }` |

For many rows there are `insertManyOrIgnore` and `upsertMany`.

`insertOrFind` is for a save that the browser sends again because it never heard the answer. It finds the stored row by its key, so a table has it when its `conflictColumns` are part of `idColumn`:

```ts
const makeNotes = makeRepository(Note, { tableName: "notes", conflictColumns: ["id"] });

const { row } = yield* notes.insertOrFind({ id, ownerId, text });
```

If the id belongs to another [owner's](#say-whose-rows-you-mean) note, it fails with `NoSuchElementError` and shows nothing of that note. `upsert` and `upsertMany` stop with a defect then and save nothing. To let an upsert take over somebody else's row on purpose, such as a phone that a new person signs in on, add `updateWhere: { ownerId: anyone }`. Compare `row` with what was sent when the same id could arrive with another text.

When messages can arrive in the wrong order, let an older one lose:

```ts
yield* books.upsert(book, { updateColumns: ["pages", "updatedAt"], updateWhere: { updatedAt: { lt: { excluded: "updatedAt" } } } });
```

`excluded` is the row that comes in; its `updatedAt` has to be the time from the message, and it is stored because it is listed. When the stored one is kept, you get `Option.none()`, also when it is somebody else's.

## Stop two people from overwriting each other

Alice and Bob open the same page, and both save. Without a version Alice's text is gone, and nobody is told. Give the table a number that counts the changes:

```ts
class Page extends Model.Class<Page>("Page")({
	id: Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int }),
	text: Schema.String,
	version: Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int }),
}) {}

const makePages = makeRepository(Page, { tableName: "pages", versionColumn: "version" });

const save = Effect.fn("Pages.save")(function* (id: number, version: number, text: string) {
	const pages = yield* makePages;
	return yield* pages.update({ id, version, text }, { columns: ["text"] });
});
```

`version` is the number that Bob's screen loaded with the page. Alice's save has raised it, so his fails with `OptimisticConcurrencyError` and changes nothing; its `reason` says whether the row is `"stale"` or `"missing"`. An [operation](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme) that lets it through answers with `Conflict`. `delete(id, version)` checks in the same way. The counting is done for you and starts at 0.

A table with a version has no `insertMany`, `upsert`, `upsertMany` or `delete({ … })` with a filter, because they would write without looking at it. To clear old rows, [write the SQL](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/long-lists.md#delete-old-rows).

To let only one caller at a time do something, such as an import, take a lock inside the transaction. The next one waits until it ends:

```ts
yield* advisoryXactLock("import-books").pipe(Effect.andThen(importBooks), transact());
```

## Write the SQL yourself

For joins, sums and everything a repository does not do. `readSql` takes the schema of one row, runs your SQL and gives you the decoded rows. Values you put in with `${…}` are safe, whoever typed them:

```ts
import { Effect, Schema } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { Book } from "./Book.ts";

const Overdue = Schema.Struct({ title: Book.fields.title, reader: Schema.String, updatedAt: Book.fields.updatedAt });

export const overdue = Effect.fn("Library.overdue")(function* (since: Date) {
	return yield* readSql(Overdue)`
		select b.title, b.updated_at, l.reader from books b
		join loans l on l.book_id = b.id
		where l.lent_at < ${since}`;
});
```

Take the fields from the models, as here, so the types stay right when a column changes. A column that the SQL forgets shows at the first run, as a `SchemaError` that names it, and not in the type check. For a single row, write ``const [row] = yield* readSql(Row)`…` ``. **`count(*)` and `sum` of whole numbers come back as a `bigint`, and `avg` and `numeric` as text.** Cast in the SQL, such as `count(*)::int`. With a `left join`, wrap each field of the joined table in `Schema.NullOr(…)`, because the row may have no partner.

A screen that shows this query does not know what it reads, so it does not refresh by itself. Put in the key of what you filter by instead of the plain value:

```ts
const Title = Schema.Struct({ title: Book.fields.title });

const rows = yield* readSql(Title)`
	select b.title from books b
	join loans l on l.book_id = b.id
	where l.reader = ${loans.bucket.reader("alice")}`;
```

It now runs again whenever a loan of Alice's changes. `readSql` is for reads; a write with SQL of your own uses the `sql` tag. What such a key is, and how to announce a write that you did in SQL, is in the guide of [`@shivaedev/changes`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#readme). Which repository read listens on what is on the [page about live reads](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/live-reads.md).

## Share a table between services

`makeBooks` builds a repository where you call it. An app gives it a name instead, builds it once, and adds the reads and writes that belong to the table:

```ts
import { Effect } from "effect";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { makeBooks } from "./Book.ts";

export const Books = defineRepository({
	id: "app/Books",
	initialize: Effect.map(makeBooks, (books) => ({
		...books,
		withoutPages: books.findMany({ where: { pages: 0 } }),
	})),
});
```

Everywhere else you write `const books = yield* Books`. Provide `Books.layer` once, in an app as `services` of the module that owns the table.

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

The registration says `migrations: migrationsIn(import.meta.dirname)`, from `@shivaedev/server/migrationsIn.ts`, and finds the files itself.

**`pnpm migrate` applies them.** It runs the new ones, each once, and if one fails, all the new ones are undone. `pnpm dev` does it when it starts and when you save a new one, and a deployment before the new version starts. A server does not migrate by itself: if a migration is missing, the web server refuses to start and names what is missing, such as `migration 4 (add_shelf)`, and the worker waits for it for up to five minutes.

**Never edit a migration that has run.** The databases that have it do not run it again, and nothing tells you that yours now looks different. Add another one.

**Columns in the SQL are written as the table has them,** `added_at` and not `addedAt`.

Each `sql` holds one statement. For a longer script, or one from a `.sql` file, use `sqlScript` from the [page about migrations](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/migrations.md), which also has indexes on large tables and running migrations without an app.

## Test it

Test against a real PostgreSQL, with your own migrations. [`@shivaedev/test-sql`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme) prepares the tables once and undoes what each test wrote. To see that a write reaches the screens, look at the screen, or at [what was announced](https://github.com/ShivaeDev/platform/tree/main/packages/changes#see-what-was-announced-in-a-test).

## Install

An app has this package through `@shivaedev/platform`. A library or a script takes:

```sh
pnpm add @shivaedev/sql effect @effect/sql-pg
```

`postgresLayer` from the first example connects. It opens up to 10 connections; `clientOptions({ maxConnections: 4 })` changes that. `clientOptions` also turns `addedAt` into `added_at`; `transformQueryNames` and `transformResultNames` replace that rule with your own. Tables with [buckets](https://github.com/ShivaeDev/platform/tree/main/packages/changes#let-a-list-refresh-by-itself) need PostgreSQL 18.

**A connection is not encrypted unless its URL says so.** Inside a private network that is fine. Over the internet, end `DATABASE_URL` with `?sslmode=verify-full`, for every process that connects.
