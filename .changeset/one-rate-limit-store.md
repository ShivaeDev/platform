---
"@shivaedev/rate-limit": minor
"@shivaedev/identity": minor
"@shivaedev/server": minor
"@shivaedev/test-kits": patch
---

### Breaking

- `@shivaedev/rate-limit`: limits are always counted in the application's PostgreSQL database, so they hold across servers and restarts. `memoryStore`, `postgresStore`, the `Store` service and custom stores are gone: delete the line that provides a store, such as `ports: memoryStore`. `rateLimit` takes `SqlClient` from the environment and fails with `SqlError` where it failed with `StoreError`. Rows whose window has ended are cleared by the next new window.
- `@shivaedev/rate-limit`: `postgresMigration` is gone, because the host of `@shivaedev/server` creates the table after the application's own migrations. An application that has a migration that runs it, such as `0005_auth_email_limits.ts`, keeps that file with its number and name, and puts the statement in place of the import:

  ```ts
  import { Effect } from "effect";
  import { SqlClient } from "effect/sql";

  export default Effect.gen(function* () {
  	const sql = yield* SqlClient.SqlClient;
  	yield* sql`create table rate_limit_windows (
  		key text primary key,
  		count bigint not null,
  		expires_at double precision not null
  	)`;
  });
  ```

  Do not delete the file: the next migration would take its number, and only the databases that already ran the old one would refuse it.
- `@shivaedev/rate-limit`: a test kit that calls `migratePostgres` or `makePostgresTestLayer` with its own `migrations` adds `rateLimitWindows` from `@shivaedev/rate-limit/rateLimitWindows.ts` to their `components`. Meander's `cms/test-support/story/postgres.ts` passes `components: [rateLimitWindows, ...migrations.components]` after `...migrations`. A kit that prepares its database through `appDatabase` or `migrateApp` has the table already.
- `@shivaedev/rate-limit`: `rateLimit` dies inside a transaction, because a rollback would forget the attempt. Call it before `transact`.
- `@shivaedev/rate-limit`: windows follow Effect's clock, so `postgresTestDatabase` is gone. A test moves past a window with `TestClock.adjust`.
- `@shivaedev/identity`: `betterAuthMount` and `accountDeletion` take `SqlClient` and no longer a rate limit `Store`, also when the Better Auth options bring their own database.
- `@shivaedev/server`: the host no longer provides a rate limit store. Limits on sign-in and in operations are counted in the application's database.

### Added

- `@shivaedev/rate-limit`: `forgetAttempts(key)` drops what was counted for a key, so its next call starts a new window. `countAttempt` counts like `rateLimit` and joins an open transaction, for a count that may go when what it counted rolls back.

### Fixed

- `@shivaedev/identity`: a deleted account leaves no count of its own deletion attempts behind.
