# Migrations

What only some migrations need. How to add one is in the [README](https://github.com/ShivaeDev/platform/tree/main/packages/sql#change-the-database).

## Several statements, or a `.sql` file

`sqlScript` from `@shivaedev/sql/sqlScript.ts` runs a text of many statements. For a file, read it from the migration:

```ts
// 0008_seed_roles.ts, beside 0008_seed_roles.sql
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem } from "effect";
import { sqlScript } from "@shivaedev/sql/sqlScript.ts";

export default Effect.gen(function* () {
	const files = yield* FileSystem.FileSystem;
	yield* sqlScript(yield* files.readFileString(import.meta.filename.replace(/\.ts$/u, ".sql")));
}).pipe(Effect.provide(NodeServices.layer));
```

**A `.sql` file that no `.ts` file reads never runs.**

## Build an index on a large table

`create index` blocks every write to the table until it is done. `create index concurrently` does not, but PostgreSQL refuses it in a transaction, and migrations run in one. Register it beside them:

```ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";

const titleIndex = {
	name: "books-title-index",
	apply: Effect.flatMap(SqlClient.SqlClient, (sql) => sql`create index concurrently if not exists books_title_idx on books (title)`),
	pending: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const ready = yield* sql`select 1 from pg_index where indexrelid = to_regclass('books_title_idx') and indisvalid`;
		return ready.length === 0 ? "the index on books.title is not built" : undefined;
	}),
};

export const migrations = { ...migrationsIn(import.meta.dirname), components: [titleIndex] };
```

`apply` runs after the migrations, at every `pnpm migrate`, so it has to be harmless when the work is done. `pending` says what is missing, for the web server and the worker, which only check.

**An index whose building broke off stays behind, unusable, and `if not exists` takes it for a good one.** The `pending` above finds it, so the web server does not start. Drop the index and run `pnpm migrate` again.

## Without an app

`migratePostgres({ loader: loadMigrationsIn(import.meta.dirname) })` runs the folder `migrations` beside the file, and `assertPostgresMigrations({ loader })` fails when one is missing, for a program that only checks. Two processes may start at once: the second waits for the first, for five seconds unless you set `lockTimeout`.
