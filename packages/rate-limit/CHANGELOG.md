# Changelog

## 0.12.5 - 2027-01-02

### Changed

- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.

## 0.12.4 - 2027-01-01

### Changed

- Whoever has to wait for more than a minute reads for how long, such as "Too many attempts. Try again in 12 minutes."

## 0.12.3 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.

## 0.12.2 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.

## 0.12.1 - 2027-01-01

### Changed

- Release with updated workspace dependencies.

## 0.12.0 - 2026-12-31

### Added

- `rateLimit` and `countAttempt` return `{ left }`, so a page can show how many attempts somebody still has.

### Changed

- A limit is a token bucket that fills evenly. After ten calls at once with `per: 10` and a window of a minute, the next one gets through after six seconds instead of at the end of the minute. The database needs no migration.

## 0.11.6 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.

## 0.11.5 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.11.4 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.

## 0.11.3 - 2026-12-25

### Changed

- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.

## 0.11.2 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.

## 0.11.1 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.

## 0.11.0 - 2026-12-23

### Added

- `forgetAttempts(key)` drops what was counted for a key, so its next call starts a new window. `countAttempt` counts like `rateLimit` and joins an open transaction, for a count that may go when what it counted rolls back.

### Breaking

- limits are always counted in the application's PostgreSQL database, so they hold across servers and restarts. `memoryStore`, `postgresStore`, the `Store` service and custom stores are gone: delete the line that provides a store, such as `ports: memoryStore`. `rateLimit` takes `SqlClient` from the environment and fails with `SqlError` where it failed with `StoreError`. Rows whose window has ended are cleared by the next new window.
- `postgresMigration` is gone, because the host of `@shivaedev/server` creates the table after the application's own migrations. An application that has a migration that runs it, such as `0005_auth_email_limits.ts`, keeps that file with its number and name, and puts the statement in place of the import:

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
- a test kit that calls `migratePostgres` or `makePostgresTestLayer` with its own `migrations` adds `rateLimitWindows` from `@shivaedev/rate-limit/rateLimitWindows.ts` to their `components`. Such a kit passes `components: [rateLimitWindows, ...migrations.components]` after `...migrations`. A kit that prepares its database through `appDatabase` or `migrateApp` has the table already.
- `rateLimit` dies inside a transaction, because a rollback would forget the attempt. Call it before `transact`.
- windows follow Effect's clock, so `postgresTestDatabase` is gone. A test moves past a window with `TestClock.adjust`.

## 0.10.0 - 2026-12-23

### Added

- `Store.forget(key)` drops the calls counted for a key.

### Breaking

- A store of your own needs a `forget(key)` beside `consume`.

## 0.9.12 - 2026-12-22

### Changed

- Update `@shivaedev/errors` from 0.22.1 to 0.23.0.
- Update `@shivaedev/sql` from 0.65.0 to 0.66.0.

## 0.9.11 - 2026-12-22

### Changed

- Update `@shivaedev/sql` from 0.64.0 to 0.65.0.

## 0.9.10 - 2026-12-22

### Changed

- Update `@shivaedev/errors` from 0.22.0 to 0.22.1.
- Update `@shivaedev/sql` from 0.63.2 to 0.64.0.

## 0.9.9 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.
- Update `@shivaedev/sql` from 0.63.1 to 0.63.2.

## 0.9.8 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.

## 0.9.7 - 2026-12-09

### Changed

- Update `@shivaedev/errors` from 0.20.0 to 0.21.0.
- Update `@shivaedev/sql` from 0.62.1 to 0.63.0.

## 0.9.6 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.19.0 to 0.20.0.

## 0.9.5 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.18.0 to 0.19.0.

## 0.9.4 - 2026-12-08

### Changed

- Update `@shivaedev/sql` from 0.62.0 to 0.62.1.

## 0.9.3 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.17.0 to 0.18.0.
- Update `@shivaedev/sql` from 0.61.0 to 0.62.0.

## 0.9.2 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.60.1 to 0.61.0.

## 0.9.1 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.60.0 to 0.60.1.

## 0.9.0 - 2026-12-07

### Added

- `tooManyRequests(key, retryAt)` from `@shivaedev/rate-limit/Store.ts` builds the `TooManyRequests` refusal the built-in stores return, so a custom store can refuse with the same message.

### Changed

- both built-in stores trace `consume` as `RateLimit.consume`. The memory store's span was `MemoryStore.consume`, and the PostgreSQL store had no span of its own; update dashboards and alerts that match `MemoryStore.consume`.

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.8.9 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.59.0 to 0.59.1.

## 0.8.8 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.58.0 to 0.59.0.

## 0.8.7 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.16.0 to 0.17.0.

## 0.8.6 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.

## 0.8.5 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.57.0 to 0.58.0.

## 0.8.4 - 2026-12-06

### Changed

- Update `@shivaedev/errors` from 0.15.0 to 0.15.1.
- Update `@shivaedev/sql` from 0.56.0 to 0.57.0.

## 0.8.3 - 2026-11-22

### Changed

- Update `@shivaedev/sql` from 0.55.0 to 0.56.0.

## 0.8.2 - 2026-11-21

### Changed

- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.

## 0.8.1 - 2026-11-21

### Changed

- Update `@shivaedev/sql` from 0.54.0 to 0.55.0.

## 0.8.0 - 2026-11-21

### Breaking

- import from `@shivaedev/rate-limit/postgresMigration.ts` instead of `@shivaedev/rate-limit/adapters/postgresMigration.ts`, which moved out of `adapters/`.

## 0.7.0 - 2026-11-20

### Changed

- a refused attempt's `TooManyRequests` says "Too many attempts. Wait a moment and try again." instead of "Rate limit exceeded".

### Breaking

- code that compared `TooManyRequests.message` with "Rate limit exceeded" branches on the tag, `key` or `retryAt` instead.

## 0.6.15 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.
- Update `@shivaedev/sql` from 0.51.0 to 0.52.0.

## 0.6.14 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.6.13 - 2026-11-19

### Changed

- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.
- Update `@shivaedev/sql` from 0.49.0 to 0.50.0.

## 0.6.12 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.48.0 to 0.49.0.

## 0.6.11 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.47.0 to 0.48.0.

## 0.6.10 - 2026-11-11

### Changed

- `StoreError` states `isRetryable` from its cause, and as `true` when the cause does not state it, so `rpcBoundary` answers a retryable store failure with `ServiceUnavailable` when the RPC declares it; a non-retryable one, such as a missing table, still answers the unexpected rejection and is reported.

## 0.6.9 - 2026-11-08

### Changed

- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.

## 0.6.8 - 2026-11-08

### Changed

- Update `@shivaedev/sql` from 0.46.3 to 0.46.4.

## 0.6.7 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.2 to 0.46.3.

## 0.6.6 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.

## 0.6.5 - 2026-11-07

### Changed

- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.

## 0.6.4 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.45.0 to 0.46.0.

## 0.6.3 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.44.0 to 0.45.0.

## 0.6.2 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.43.0 to 0.44.0.

## 0.6.1 - 2026-11-05

### Changed

- Update `@shivaedev/sql` from 0.42.0 to 0.43.0.

## 0.6.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.5.3 - 2026-11-05

### Changed

- Update `@shivaedev/sql` from 0.40.0 to 0.41.0.

## 0.5.2 - 2026-11-04

### Changed

- Update `@shivaedev/sql` from 0.39.0 to 0.40.0.

## 0.5.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.5.0 - 2026-11-04

### Added

- The PostgreSQL story fixture exposes `elapseWindows(duration)` to age stored reservations without waiting on wall time.

## 0.4.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.3.3 - 2026-11-04

### Changed

- Update `@shivaedev/errors` from 0.7.0 to 0.8.0.
- Update `@shivaedev/sql` from 0.36.0 to 0.36.1.

## 0.3.2 - 2026-11-03

### Changed

- Update `@shivaedev/sql` from 0.35.0 to 0.36.0.

## 0.3.1 - 2026-11-03

### Changed

- Update `@shivaedev/errors` from 0.6.0 to 0.7.0.
- Update `@shivaedev/sql` from 0.34.0 to 0.35.0.

## 0.3.0 - 2026-11-03

### Added

- Expose `postgresTestDatabase` with an `expireWindows` fixture for isolated PostgreSQL stories exercising expired budgets.

## 0.2.1 - 2026-11-02

### Changed

- Update `@shivaedev/sql` from 0.32.0 to 0.33.0.

## 0.2.0 - 2026-11-02

### Added

- `@shivaedev/errors`' shared `TooManyRequests` accepts optional `key` and `retryAt` fields, preserving rate-limit details across RPC while still accepting message-only failures.

### Breaking

- `@shivaedev/rate-limit` now fails with the shared `TooManyRequests`. Replace imports from `@shivaedev/rate-limit/TooManyRequests.ts` with `@shivaedev/errors/taxonomy.ts` and add `@shivaedev/errors` as a dependency. Use that shared schema in contract rejections and custom stores. Its `key` and `retryAt` fields are optional because other callers can create message-only failures; check for their presence before using them. The limiter continues to supply both fields. The old module is removed without an alias.

## 0.1.0 - 2026-11-01

### Added

- Admit per-key budgets through `@shivaedev/rate-limit`, with an Effect-clock memory store, a PostgreSQL adapter, and typed `TooManyRequests` carrying a retry time.
- Include rate limiting in Platform and demonstrate a per-user note creation budget in generated applications.
