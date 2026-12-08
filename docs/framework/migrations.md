# Native SQL migrations

A migration is a numbered `.ts` file whose default export is an Effect that uses the same `SqlClient` as the application's repositories. Each module keeps its migrations in a `migrations` folder beside its server registration. Use `migratePostgres` to serialize runners and `assertPostgresMigrations` to check the ledger at startup, as described in the [PostgreSQL guide](./postgres-migrations.md).

## Add a migration file

```ts
// src/modules/orders/server/migrations/0001_create_orders.ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table orders (id integer primary key, name text not null unique)`;
});
```

The module's registration writes `migrations: migrationsIn(import.meta.dirname)` from `@shivaedev/server/migrationsIn.ts`, which loads the `migrations` folder beside it with Node's file system provided. Adding a migration means adding one file, with the next four-digit number and a snake_case name; there is no import list. The first run returns `[[1, "create_orders"]]`, and running again returns `[]`.

Author migrations as `.ts` files. SQL kept in a `.sql` file runs when a `.ts` migration reads it and passes its text to `sqlScript` from `@shivaedev/sql/sqlScript.ts`, as [the sql guide](../../packages/sql/README.md#postgresql-migrations-one-discovered-folder) shows; a `.sql` file nothing reads never runs.

## What the runner owns

- A runner outside the host calls `loadMigrationsIn(directory)` from `@shivaedev/sql/loadMigrationsIn.ts` with the same folder that contains `migrations`, and provides `FileSystem` and `Path` itself. It delegates discovery to Effect's `MigratorFileSystem.fromFileSystem`.
- The runner ensures the ledger exists and runs the pending batch through `SqlClient.withTransaction`, including its ledger entries. The default ledger table is `effect_sql_migrations`, recording migration IDs, names and creation timestamps; `migratePostgres`'s `table` option names another.
- A migration-body failure aborts the batch. The runner fails with a typed `MigrationError` with `kind: "Failed"` whose `cause` is the body's failure, such as its `SqlError`. Startup should fail visibly, so let it reach the host rather than catching it inside the run.

## Ledger policy

The native runner uses the highest applied ID as its cutoff. It does not replay an added migration below that cutoff, and its ledger does not checksum migration contents. `migratePostgres` refuses such a migration instead of skipping it: a loaded ID at or below the latest applied ID that is missing from the ledger fails with `MigrationError` (`kind: "BadState"`) before the batch runs. Treat applied migrations as immutable and append higher IDs; Platform does not checksum their contents.

`migratePostgres` serializes runners for the same ledger with a PostgreSQL advisory lock. Database-specific operations that cannot execute inside a transaction, such as nontransactional DDL, do not fit this runner's ordinary batch. Platform has no existing-database baselining, schema-diff generation or migration authoring CLI.

These migrations evolve application tables and data. They do not rebuild event projections or introduce event sourcing. Repository models still describe the application's expected row codecs; changing a model alone does not alter a table.
