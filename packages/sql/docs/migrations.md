# Migrations

For someone who runs migrations without `appHost`, changes a table that is in use, or wonders why a start was refused. How to add one is in the [README](https://github.com/ShivaeDev/platform/tree/main/packages/sql#change-the-database).

## Several statements, or a `.sql` file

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

`sqlScript` also takes the text itself. A `.sql` file that no `.ts` file reads never runs. Commands of `psql`, such as `\copy`, do not work.

## Two branches with the same number

Numbers count over the whole app, and two that are equal stop it at its start, before anything has run. Give the one that was merged later the next number. The message names both files when they are in one folder; when they are in two modules it only says that there are duplicates. A number below one that has already run is refused as well, so use the next number and not the date.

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

`apply` runs after the migrations, at every start, so it has to be harmless when the work is done. `pending` says what is missing, for a process that only checks. **An index whose building broke off stays behind, unusable, and `if not exists` takes it for a good one.** The `pending` above finds it, so a process that checks does not start; drop it and start again.

## Change a table while the app runs

During a deployment the old version still works with the new table. Add columns that may be empty or have a default, and drop a column only in the release after the one that stopped using it.

## Run them without an app

```ts
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { loadMigrationsIn } from "@shivaedev/sql/loadMigrationsIn.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";

export const migrate = migratePostgres({
	loader: loadMigrationsIn(import.meta.dirname).pipe(Effect.provide(NodeServices.layer)),
	lockTimeout: "30 seconds",
});
```

`loadMigrationsIn` takes the folder that contains `migrations`. The result lists what ran, such as `[[1, "create_books"]]`, and is empty when there was nothing to do.

| What happens                    | Result                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| Two processes start at once     | One runs them, the other waits and finds them done                                               |
| The other takes too long        | It fails after `lockTimeout` with a `SqlError`. The time a migration itself takes is not limited |
| One of the new migrations fails | None of the new ones stays, and those from before are untouched                                  |

What has run is remembered in the table `effect_sql_migrations`. Another name goes in `table`, and must be the same in every process.

## Start only when the database is ready

When a separate step runs the migrations, the server should check and not run them. In an app that is [`migrations.mode`](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme). Without one, call `assertPostgresMigrations({ loader })` from `@shivaedev/sql/assertPostgresMigrations.ts` before you serve; it fails and names what is missing. Migrations that are newer than the program are fine, so an old version keeps working during a deployment.

It compares numbers and names. It does not look at the tables, so it does not notice a change made by hand.
