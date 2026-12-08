# PostgreSQL migrations

Use `migratePostgres` from `@shivaedev/sql/migrations.ts` with the `migrations` folder that `loadMigrationsIn` from `@shivaedev/sql/loadMigrationsIn.ts` discovers, as the [migrations guide](./migrations.md) describes. It serializes runners for one ledger, including the first run on an empty database, and executes each pending batch in a transaction.

```ts
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { loadMigrationsIn } from "@shivaedev/sql/loadMigrationsIn.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";

const migrations = loadMigrationsIn(import.meta.dirname).pipe(Effect.provide(NodeServices.layer));

const runMigrations = migratePostgres({
	table: "app_migrations",
	loader: migrations,
	lockTimeout: "30 seconds",
});
```

Provide the application's `PgClient` layer and complete migrations before serving requests. Every runner of a ledger must use the same helper and ledger spelling.

## Behavior

| Scenario                                              | Result                                                                                          |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Fresh database                                        | Creates the ledger and applies the initial migration.                                           |
| Upgrade                                               | Applies only new numbered migrations.                                                           |
| Rerun                                                 | Returns no work and leaves persisted rows unchanged.                                            |
| Failed pending batch                                  | Rolls back its DDL, rows and ledger entries while retaining previously committed migrations.    |
| Failed first batch                                    | Rolls back the new ledger together with the batch.                                              |
| Concurrent runners on a new or existing ledger        | The second waits on an advisory lock, then sees the committed ledger. Each migration runs once. |
| Expired lock timeout                                  | Fails with a typed `SqlError` whose reason is `LockTimeoutError`.                               |
| Infinite lock timeout                                 | Sets PostgreSQL's transaction-local lock timeout to zero.                                       |
| Unapplied migration at or below the latest applied ID | Fails with `MigrationError` (`kind: "BadState"`) naming the missing IDs and applies nothing.    |

A migration-body SQL failure fails the run with a typed native `MigrationError` (`kind: "Failed"`) whose `cause` is the original `SqlError`.

## Check the ledger before serving

`assertPostgresMigrations` from `@shivaedev/sql/assertPostgresMigrations.ts` checks that the loader's migration IDs and names are present in the ledger. It does not execute migrations or create the ledger. Missing or pending migrations and a mismatched name fail with `MigrationError`. A loader whose entries are a subset of the applied ledger passes.

Pass `migrations: { loader: migrations, table: "app_migrations", mode: "check" }` to `appHost` to use this assertion during database initialization. `mode: "wait"` polls the same assertion until the ledger is current. The starter's web process uses check mode after its pre-deploy migration and its worker uses wait mode; run `pnpm migrate` separately to apply migrations, as the [quickstart](./quickstart.md#health-and-migrations) describes. The assertion checks the ledger, not table structure or edited migration content.

## Application decisions

`lockTimeout` covers lock waits, including migration DDL. It does not bound the migration's running time. Choose a deployment or statement timeout separately. The advisory lock is scoped to the database and keyed by the ledger name.

Use immutable, increasing migration IDs. The ledger records applied migrations; it does not detect edited migration content or schema drift. Transactional rollback covers the tested table creation and inserts. Concurrent indexes, external side effects, process crash recovery and rollout compatibility require application-specific verification. Use the ledger assertion for startup readiness, and `migrationsIn(import.meta.dirname)` on a module registration, or `loadMigrationsIn(import.meta.dirname)` without the host, for the `migrations` folder beside the code that registers it; other operational interfaces remain application choices.
