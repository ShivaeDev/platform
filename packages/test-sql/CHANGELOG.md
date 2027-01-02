# Changelog

## 0.38.11 - 2027-01-02

### Changed

- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.

## 0.38.10 - 2027-01-02

### Changed

- Update `@shivaedev/sql` from 0.81.3 to 0.82.0.

## 0.38.9 - 2027-01-01

### Changed

- Update `@shivaedev/local-postgres` from 0.21.1 to 0.21.2.
- Update `@shivaedev/sql` from 0.81.2 to 0.81.3.

## 0.38.8 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.81.1 to 0.81.2.

## 0.38.7 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.81.0 to 0.81.1.

## 0.38.6 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.80.1 to 0.81.0.

## 0.38.5 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.80.0 to 0.80.1.

## 0.38.4 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.79.1 to 0.80.0.

## 0.38.3 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.79.0 to 0.79.1.

## 0.38.2 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.78.3 to 0.79.0.

## 0.38.1 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.78.2 to 0.78.3.

## 0.38.0 - 2026-12-31

### Changed

- Copy a story's database as files instead of through PostgreSQL's log. With several test workers a copy takes about half as long, and an app with 634 tests ran its suite in 152 instead of 171 seconds.

### Breaking

- `tableColumns` is gone. Ask PostgreSQL's `information_schema.columns` in your story.

## 0.37.3 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.78.0 to 0.78.1.

## 0.37.2 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.77.2 to 0.78.0.

## 0.37.1 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.

## 0.37.0 - 2026-12-31

### Added

- `everyOrder` runs calls at once in every order in which their statements can meet, and fails the story when one of them ends as the calls never do one after the other. It prints the statements that led there.

### Changed

- `heldLock` runs its statement through `transact`, so a repository can write in it.

### Breaking

- Remove `raceWithLock`. Give the same calls to `everyOrder` from `@shivaedev/test-sql/server/everyOrder.ts` as `calls`, prepare their data in `given` and read the result in `ending`. It needs no lock, no pool size and no `count`, and it returns the outcomes instead of one result for each call. For a story about somebody who waits behind a certain lock, use `heldLock` and `waitForBlockedSessions`.

## 0.36.16 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.36.15 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.76.0 to 0.77.0.

## 0.36.14 - 2026-12-25

### Changed

- Update `@shivaedev/sql` from 0.75.0 to 0.76.0.

## 0.36.13 - 2026-12-25

### Changed

- Server stories run up to a tenth faster: a test worker migrates its database once and copies it for every spec file, instead of migrating again in each file. One database per worker stays on the test server after a run, and the next run drops it.

## 0.36.12 - 2026-12-25

### Changed

- Update `@shivaedev/sql` from 0.73.0 to 0.74.0.

## 0.36.11 - 2026-12-25

### Changed

- Update `@shivaedev/sql` from 0.72.1 to 0.73.0.

## 0.36.10 - 2026-12-24

### Changed

- Update `@shivaedev/local-postgres` from 0.20.0 to 0.21.0.

## 0.36.9 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.72.0 to 0.72.1.

## 0.36.8 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.71.0 to 0.72.0.

## 0.36.7 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.70.1 to 0.71.0.

## 0.36.6 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.

## 0.36.5 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.69.0 to 0.70.0.

## 0.36.4 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.3 to 0.69.0.

## 0.36.3 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.2 to 0.68.3.

## 0.36.2 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.1 to 0.68.2.

## 0.36.1 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.0 to 0.68.1.

## 0.36.0 - 2026-12-23

### Breaking

- the `migrations` of a test layer and of `migrationSteps` take no `release` any more. Delete it.

## 0.35.1 - 2026-12-23

### Fixed

- PostgreSQL tests in a GitHub Actions job also run with a database user who is not a superuser. The Layer then leaves the server's disk settings as they are; before, it failed with `permission denied to set parameter "fsync"`.

## 0.35.0 - 2026-12-23

### Added

- `heldLock(lock)` from `server/heldLock.ts` holds a lock while a story goes on, so that a save stays on its way until `release`. It replaces the pair of `Deferred`s and the forked transaction that an app wrote for this.

### Breaking

- the database fixtures no longer provide `PgPool` either.
- `observeUntil` has no option `every` any more. It reads every 25 milliseconds.

## 0.34.0 - 2026-12-23

### Changed

- `migrationSteps` and `makePostgresTestLayer` need no `lockTimeout`, so a backfill story passes the `migrations` of the app's modules as they are.
- A missing test database and a stopped PostgreSQL server are named in the error, with the setup command to run.

### Breaking

- `initialize` of `makePostgresTestLayer` is always a function of the database's URL. Write `initialize: () => effect` where you passed an Effect. An app that starts from an `AppDescription` deletes the option and takes `appTestDatabase(app)`.
- `connectionLimitHint` is now `connectionHint`, because it explains more than the connection limit. Import it from `@shivaedev/test-sql/server/connectionHint.ts`.

## 0.33.0 - 2026-12-22

### Changed

- PostgreSQL tests in a GitHub Actions job no longer stop while the server waits for a slow disk. The Layer turns off `fsync`, `full_page_writes` and `synchronous_commit`, because the job throws the server away. Apps need no change to their workflow. Platform's own test groups took about 4 % less time with these settings.

### Breaking

- `postgresTestUrl(name)` refuses the address of a database on another machine, however the tests were started. Point the variable at a database on `localhost` or `127.0.0.1`, port 55432 or 5432.
- In a GitHub Actions job, the test database Layer needs a superuser in its URL, like the `postgres` role of the official image, because it now changes server settings.
- The type `PostgresColumn` is gone from `@shivaedev/test-sql/server/tableColumns.ts`. Write `{ readonly name: string; readonly type: string }`.
- `disconnectProxy` is gone. To take the database away from a running app, put a small TCP proxy of your own between the two in the story kit.

## 0.32.0 - 2026-12-22

### Breaking

- `migrationUpgrade`, `assertModelColumns` and `ModelColumnMismatch` are gone. Use `migrationSteps` to seed rows in an old schema and migrate them, and compare `tableColumns(table)` with the columns you expect.
- `waitForHeldLock` is gone. Use `waitForBlockedSessions` to wait for a session behind a lock, or `observeUntil` with a query on `pg_locks`.
- `migrateTo` of `migrationSteps` no longer looks for two migrations with one id and name. Effect's `Migrator` still refuses a loader that repeats an id.

## 0.31.6 - 2026-12-22

### Changed

- Startup no longer sweeps `effect_test_<id>` databases in the naming format that old versions used. Drop such a database by hand if a server still has one.

### Fixed

- A worker whose role may not drop the databases that another role's exited worker left starts beside them. It failed with SQLSTATE `42501`, at random, when a worker of another role exited just before.

## 0.31.5 - 2026-12-21

### Changed

- Update `@shivaedev/sql` from 0.63.1 to 0.63.2.

## 0.31.4 - 2026-12-13

### Changed

- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.

## 0.31.3 - 2026-12-09

### Changed

- Update `@shivaedev/sql` from 0.62.1 to 0.63.0.

## 0.31.2 - 2026-12-08

### Changed

- Update `@shivaedev/local-postgres` from 0.18.1 to 0.18.2.

## 0.31.1 - 2026-12-08

### Changed

- Update `@shivaedev/local-postgres` from 0.18.0 to 0.18.1.

## 0.31.0 - 2026-12-08

### Breaking

- `postgresTestUrl(name).url` is now a `Redacted<string>` that is always present. An unset URL gives `configured: false` and a placeholder URL that skipped stories never connect to. Migrate by passing `testDatabase.url` straight to `makePostgresTestLayer`, `emptyPostgres` or `PgClient`, and delete your own `Redacted.make(testDatabase.url ?? "postgresql://…")`. Read the plain string with `Redacted.value(testDatabase.url)` where a tool needs it.

## 0.30.0 - 2026-12-08

### Breaking

- the PostgreSQL test options no longer take `connectRetrySchedule`, `acquireTimeout` or `transformJson`. Delete them; the fixed values are those of sql's `postgresLayer` above.

## 0.29.2 - 2026-12-07

### Changed

- Update `@shivaedev/local-postgres` from 0.17.1 to 0.17.2.
- Update `@shivaedev/sql` from 0.60.1 to 0.61.0.

## 0.29.1 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.60.0 to 0.60.1.

## 0.29.0 - 2026-12-07

### Added

- `postgresTestUrl(name)` returns a `requirement` that names the variable to set.

### Changed

- When `CI` is set, a missing PostgreSQL test URL now fails collection with `PostgreSQL kit not run in CI: set <NAME> to run it against PostgreSQL. CI never skips it, because a skipped test proves nothing.`, the same instruction the local notice gives, instead of `CI requires <NAME>; skipped PostgreSQL tests prove nothing.`

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.28.0 - 2026-12-07

### Breaking

- The `disconnectProxy` signals `disconnecting`, `allHeld` and `dropped` are `Effect<void>` values instead of Promises. Replace `Effect.promise(() => proxy.allHeld)` with `proxy.allHeld`, and the same for the other two. Each completes at once when its event has already happened.

## 0.27.1 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.58.0 to 0.59.0.

## 0.27.0 - 2026-12-07

### Breaking

- The proxy that `disconnectProxy` acquires has `close` as an `Effect<void>` instead of a function that returns a Promise. Closing the proxy's scope still closes it; code that called `proxy.close()` yields `proxy.close` instead.

## 0.26.5 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.57.0 to 0.58.0.

## 0.26.4 - 2026-12-06

### Changed

- Update `@shivaedev/local-postgres` from 0.17.0 to 0.17.1.
- Update `@shivaedev/sql` from 0.56.0 to 0.57.0.

## 0.26.3 - 2026-11-22

### Changed

- A role or server connection budget below the README's formula can make a worker start or a clone open fail now and then with SQLSTATE 53300, and pass on a rerun. This has been so since the Effect 4.1.4 upgrade, which shipped in an earlier release: the worker closes each administrative connection before it opens its next one, but PostgreSQL counts the closed session until its backend exits, a moment later. Before 4.1.4, the close waited for that exit, so such a budget worked. Allow the transient administrative connection that the formula names, and keep it free right after each create or drop. Raise the role's connection limit or `max_connections` to the formula, or run fewer workers (`vitest run --maxWorkers=4`).

## 0.26.2 - 2026-11-22

### Changed

- Update `@shivaedev/sql` from 0.55.0 to 0.56.0.

## 0.26.1 - 2026-11-21

### Changed

- Update `@shivaedev/sql` from 0.54.0 to 0.55.0.

## 0.26.0 - 2026-11-21

### Breaking

- import from `@shivaedev/test-sql/server/postgresTestContext.ts` instead of `@shivaedev/test-sql/server/adapters/postgresTestContext.ts`, which moved out of `adapters/`.

## 0.25.6 - 2026-11-20

### Changed

- Update `@shivaedev/sql` from 0.52.0 to 0.53.0.

## 0.25.5 - 2026-11-20

### Changed

- Update `@shivaedev/sql` from 0.51.0 to 0.52.0.

## 0.25.4 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.25.3 - 2026-11-19

### Changed

- Update `@shivaedev/sql` from 0.49.0 to 0.50.0.

## 0.25.2 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.48.0 to 0.49.0.

## 0.25.1 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.47.0 to 0.48.0.

## 0.25.0 - 2026-11-11

### Added

- `postgresTestUrl` falls back to the local `platform_test_<name>` database for a `PLATFORM_<NAME>_TEST_DATABASE_URL` variable that is not set, so a focused test run needs no setup. Other variable names and the `CI` refusal are unchanged.

### Fixed

- `raceWithLock` fails with the new `FinishedBeforeBlocking` error as soon as a contender has finished while the holder still holds the lock and every other contender has finished too or is blocked, naming the finished contenders' indexes and the blocked count. Before, such a race waited out its whole deadline and failed with `NeverSettled`, and under a controlled clock a contender still opening its connection could be counted as never blocking.

## 0.24.9 - 2026-11-11

### Changed

- `withTestTransaction` and `raceWithLock` call `transact` without an identity `onSqlError` and need the `@shivaedev/sql` release that allows it; their behavior is unchanged.

## 0.24.8 - 2026-11-08

### Changed

- Update `@shivaedev/sql` from 0.46.3 to 0.46.4.

## 0.24.7 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.2 to 0.46.3.

## 0.24.6 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.

## 0.24.5 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.

## 0.24.4 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.45.0 to 0.46.0.

## 0.24.3 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.44.0 to 0.45.0.

## 0.24.2 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.43.0 to 0.44.0.

## 0.24.1 - 2026-11-05

### Changed

- Update `@shivaedev/sql` from 0.42.0 to 0.43.0.

## 0.24.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.23.0 - 2026-11-05

### Breaking

- Replace `server/internal/` with `server/` in module imports.

## 0.22.0 - 2026-11-05

### Breaking

- Replace the fixed-environment `databaseUrl` and `postgres` exports from `@shivaedev/test-sql/server/emptyPostgres.ts` with `emptyPostgres(url)`. Consumers select their URL with `postgresTestUrl(name)`, use its `configured` value for the story kit's `runIf`, and pass the redacted URL to `emptyPostgres`.

## 0.21.2 - 2026-11-04

### Changed

- Update `@shivaedev/sql` from 0.39.0 to 0.40.0.

## 0.21.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.21.0 - 2026-11-04

### Added

- Wait for a named advisory lock held by another process with `waitForHeldLock`, or sessions blocked behind a backend with `waitForBlockedSessions`, using bounded PostgreSQL catalog observations.

## 0.20.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.19.0 - 2026-11-04

### Added

- Let PostgreSQL catalog observations and lock races drive a test clock between reads with `clock: "test"`, including their failure deadline.

## 0.18.2 - 2026-11-04

### Changed

- Update `@shivaedev/sql` from 0.36.0 to 0.36.1.

## 0.18.1 - 2026-11-03

### Changed

- Update `@shivaedev/sql` from 0.35.0 to 0.36.0.

## 0.18.0 - 2026-11-03

### Added

- Read live PostgreSQL column names and exact types with `tableColumns(table)`, without requiring migrations. Migration upgrade checks reuse this readout.

### Breaking

- Import the `PostgresColumn` type from `@shivaedev/test-sql/server/tableColumns.ts` instead of `@shivaedev/test-sql/server/migrationUpgrade.ts`.

## 0.17.0 - 2026-11-03

### Added

- `test-sql` fixtures expose `PgPool` and accept production pool options for preparation, shared databases, clones and administration.
- The `storyDatabase` controller lets a trait select an empty or migrated template before acquiring a story's scoped database clone.

### Fixed

- `test-sql` builds fixture clients through the production SQL Layer, keeping clone pool maintenance on the live clock, Reactivity local to each database and sockets closed before database cleanup.

### Breaking

- Remove `connection` from `test-sql/server/internal/databases.ts`. Consumers of that internal helper must use `postgresLayer(url, { maxConnections, ...options })` from `@shivaedev/sql/postgresLayer.ts`.

## 0.16.2 - 2026-11-02

### Changed

- Update `@shivaedev/sql` from 0.32.0 to 0.33.0.

## 0.16.1 - 2026-11-02

### Fixed

- Keep `migrationSteps().migrateTo` and the starting phase of `migrationUpgrade` at the requested numbered migration without running current-schema components or publishing a release. Full migration runs still apply components and record the configured release through `migratePostgres`.
- Route PostgreSQL URLs with `host` or `port` query parameters through the disconnect proxy, so `setReachable(false)` cuts existing connections and refuses new ones.
- Allow rollback tests to be interrupted while waiting for a pooled connection without turning interruption into a failure.
- Include the lock holder's connection acquisition in a race's lock-taking timeout.

## 0.16.0 - 2026-11-01

### Added

- Export `postgresTestUrl(name)` from `server/adapters/postgresTestUrl.ts` to share PostgreSQL test collection gates. It returns `{ url, configured }`, treats absent and empty URLs as missing, and refuses missing URLs when `CI` is nonempty.

### Fixed

- Run cloned PostgreSQL pools' housekeeping timers on the live clock so large story TestClock jumps do not wake pool maintenance once per simulated minute. Story Effects retain their TestClock.

### Breaking

- `emptyPostgres` now refuses collection in CI without `PLATFORM_SQL_TEST_DATABASE_URL` and treats an empty URL as missing locally. Supply a nonempty PostgreSQL test URL in CI; use `postgresTestUrl(name).configured` for other PostgreSQL story gates.

## 0.15.3 - 2026-11-01

### Changed

- Update `@shivaedev/sql` from 0.29.0 to 0.30.0.

## 0.15.2 - 2026-10-31

### Changed

- Update `@shivaedev/sql` from 0.28.0 to 0.29.0.

## 0.15.1 - 2026-10-31

### Changed

- Update `@shivaedev/sql` from 0.27.0 to 0.28.0.

## 0.15.0 - 2026-10-30

### Added

- `observeUntil(read, settled, waitingFor, options?)` from `@shivaedev/test-sql/server/observeUntil.ts` waits for PostgreSQL state that sends no notification, such as sessions in `pg_stat_activity` or lock waiters. It repeats one read on live time, even under a paused test clock, and returns the value once `settled` holds for `stableReads` reads in a row (default 2), so a value that flips back is not accepted. When `within` (default 5 seconds) runs out it fails with a typed `NeverSettled` whose message names what it waited for, the read count and the last value.

### Breaking

- `raceWithLock` waits for its contenders to block through `observeUntil`, so that wait runs on live time. Its `timeout` now bounds each phase on its own: taking the lock and the contenders' finish after release still fail with `TimeoutError`, while contenders that never all block fail with `NeverSettled` naming how many blocked. Handle `NeverSettled` wherever you handled the `TimeoutError` of contenders that never queued on the lock.

## 0.14.0 - 2026-10-30

### Added

- A scoped PostgreSQL disconnect proxy supports disconnecting, refusing and stalling traffic, holding disconnect acknowledgements, observing open clients and dropping LISTEN notifications. Test kits can share the environment reader and empty PostgreSQL template.
- Shared story answer readouts translate Effect failures into words for package test kits.

## 0.13.0 - 2026-10-30

### Added

- `raceWithLock` takes `count: "every blocked session"` for contenders whose SQL runs on other fibers, such as an HTTP server's handlers. The holder then releases once it blocks as many sessions as there are effects.

### Fixed

- `raceWithLock` releases its holder once its own contenders wait, instead of hanging until its timeout when another session also waits on the holder. Each contender's statements now start with a `/* raceWithLock <holder pid>.<index> */` comment.

## 0.12.0 - 2026-10-30

### Added

- Export every engine module through the package's existing `.ts` wildcard, including modules under `internal/` in `test` and `vitest-rerun` and `server/internal/` in `test-story` and `test-sql`, so downstream kits can reuse them directly. Importing the rerun worker leaves test execution to its direct launch.

### Changed

- Generate disposable PostgreSQL database names through Effect's Random service.

### Fixed

- SQL decodes migration ledger, release ownership and change-coverage rows before using them. Malformed rows fail with `SchemaError` instead of being treated as current, pending or a different owner.
- SQL generates worker identities and change-listener heartbeat tokens through Effect's `Random` service.

### Breaking

- Schema component failures now reach SQL migration and readiness callers, server startup and test-sql migration helpers with their original error, tag and cause, and log the component name. Handle the component's own error instead of a wrapping `MigrationError` with kind `Failed`. When annotating migration options with fallible components, supply their error type as the second generic parameter; the default describes components that cannot fail.
- Declare `WorkerRelease` through `defineService`. Consumers using the old class as a type must use `Context.Service.Identifier<typeof WorkerRelease>`; yielding the service and providing its value stay the same.

## 0.11.0 - 2026-10-30

### Added

- `raceWithLock` holds a native PostgreSQL row, table or advisory lock until every competing call is queued, then releases the holder and returns each call's result or typed failure in input order.

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.10.2 - 2026-10-28

### Changed

- Release with updated workspace dependencies.

## 0.10.1 - 2026-10-27

### Changed

- Release with updated workspace dependencies.

## 0.10.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/effect-test-sql` to `@shivaedev/test-sql`. Change dependency declarations and imports from `@shivaedev/effect-test-sql/...` to `@shivaedev/test-sql/...`; module paths inside the package are unchanged.

## 0.9.3 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.9.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.9.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.9.0 - 2026-10-25

### Added

- `makePostgresTestLayer` accepts `initialize` instead of `migrations` to run an application's complete production database initializer once against the prepared template. Pass an Effect using the supplied SQL services or a callback receiving the template's redacted URL. Initialization and optional subsequent fixtures finish and release scoped resources before cloning; deployment stories can still select the empty template. Replace a dummy `migrations` loader and initializer in `fixtures` with `initialize: (url) => migrateDatabase(url)`.

### Breaking

- `PostgresTestOptions` is now a union requiring exactly one of `migrations` and `initialize`. Wrappers that read `options.migrations` must first narrow `options.initialize === undefined`. Replace interfaces extending `PostgresTestOptions` with intersection type aliases. Existing calls supplying migrations retain their behavior.

## 0.8.8 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.8.7 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.8.6 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.8.5 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.8.4 - 2026-10-25

### Added

- Migration options accept schema components beside the numbered loader. Components apply after the ledger commits and report pending work through the same readiness check and host wait loop.
- `pgBossSchema` registers pg-boss installation and upgrades as a schema component, reporting the schema's installed and required versions.

### Changed

- Generated apps migrate pg-boss through their migration list and start producers and workers with schema migration disabled.

### Fixed

- Migration-step controllers capture schema-component services when constructed, keeping subsequent migration calls free of external service requirements.

## 0.8.3 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.8.2 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.8.1 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.8.0 - 2026-10-19

### Added

- Quality's `manifests/exports-shape` rule checks exports at the package root and in workspace members by default. Modules use one file-preserving TypeScript wildcard with matching source, types and runtime targets; root entries, exact non-code assets, package metadata and null blocks are allowed.

### Breaking

- Quality's Biome preset moves from `@shivaedev/quality/biome` to `@shivaedev/quality/biome/preset.json`. Change the `extends` entry in your Biome config to the new path; the old alias is removed. TypeScript preset paths are unchanged.
- `@shivaedev/effect-pg-boss`, `@shivaedev/effect-test-sql`, `@shivaedev/local-postgres` and `@shivaedev/test-story` expose server modules at their file paths. Add `/server/` after the package name in imports, for example `@shivaedev/test-story/server/storyKit.ts`. The shortened paths are removed; internal server modules remain blocked.
- Work Board moves `@shivaedev/work-board/client/client.ts` to `@shivaedev/work-board/browserClient.ts`; change browser-client imports to that file path. `@shivaedev/work-board/client/document/View.ts` is removed: consume document queries with your own renderer, or use the bundled Board browser UI. The client bundle stays private and the old export overrides are removed.

## 0.7.5 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.7.4 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.7.3 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.7.2 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.7.1 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.7.0 - 2026-10-19

### Added

- `PostgresTestOptions` accepts effect-sql's `SqlNameTransforms`, including the options returned by `clientOptions`, for preparation, shared and isolated PostgreSQL clients. Reuse the app's client options without a test-only name mapping.
- `assertModelColumns` uses the current PostgreSQL client's name transforms to compare database columns with model fields and report mismatches in model field names. Calls without a configured mapping retain literal column comparisons.

## 0.6.1 - 2026-10-18

### Changed

- Release with updated workspace dependencies.

## 0.6.0 - 2026-10-18

### Added

- `PostgresTestDatabase.awaitCleanup`, a native `Effect<void>` that waits for already-queued drops and preserves cleanup failures as SQL defects.
- Select an empty or migrated database from one test layer with `PostgresTestDatabase.clone(template)` or `withIsolatedDatabase(effect, { template })`. `PostgresTestTemplate` names the choices; migrated clones remain the default. Story traits can choose a template before acquiring their app services.
- Accept a scoped `PostgresTestLoader` callback in `fixtures` that receives the migrated template's redacted URL, so app options can open their own pool during once-per-layer preparation. Existing fixture Effects remain supported.

### Changed

- Drop isolated databases in the background and await outstanding cleanup when the PostgreSQL test layer closes.

### Fixed

- Retry database drops when PostgreSQL's connection budget is exhausted, and sweep abandoned local test databases at startup. Retries use live time even when a test clock is paused. Permanent cleanup failures still surface as SQL defects when the layer closes.

## 0.5.5 - 2026-10-18

### Changed

- Release with updated workspace dependencies.

## 0.5.4 - 2026-10-18

### Fixed

- Align published framework dependencies with the current releases.

## 0.5.3 - 2026-10-18

### Fixed

- Close the isolated test's application scope before closing its SQL services and dropping its database.

## 0.5.2 - 2026-10-17

### Changed

- Block `@shivaedev/effect-test-sql/internal/*` imports; use the public test isolation modules instead.

## 0.5.1 - 2026-10-17

### Fixed

- The `migrateTo(name: string | number)` helper returned by `migrationSteps` accepts zero-padded migration names as written, unpadded names and bare numeric ids. Unknown or ambiguous targets fail with a typed `MigrationError` naming the requested target.

## 0.5.0 - 2026-10-17

### Added

- `migrationSteps(appMigrations)` from `migrationSteps.ts` provides `migrateTo("1_name")` and `migrateToLatest` on the current PostgreSQL client, so tests can seed old-schema rows before running a backfill. Unknown names fail with a typed `MigrationError`; loader dependencies and scope stay explicit.
- `makePostgresTestLayer({ prepare: false, ... })` skips migration and fixture preparation, giving isolated tests and test-story stories empty databases without a second migration list.

## 0.4.0 - 2026-10-17

### Added

- `PostgresTestOptions.maxConnections` configures the preparation, shared and isolated database pool limit per suite.

### Fixed

- `makePostgresTestLayer` keeps its administration connection alive until fixture cleanup, so an idle period cannot leave database finalizers waiting for a new pooled connection during scope closure.
- Test database pools default to two connections, and administrative connections close after each create or drop, so concurrent database copies use a smaller PostgreSQL connection budget. Fresh scoped administration connections preserve database cleanup after idle periods without retaining a worker-lifetime connection.
- Setup, rollback and isolated test wrappers explain PostgreSQL connection-limit failures with `max_connections` and a `vitest run --maxWorkers=4` suggestion while retaining SQLSTATE `53300`.
- Publish against `@shivaedev/effect-sql` 0.5.0 so a generated app shares the same SQL service tags as Platform.

## 0.3.0 - 2026-10-13

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/sql-pg` 4.0.4 alongside it, whose native PostgreSQL client replaces `pg`.

## 0.2.0 - 2026-10-13

### Added

- `migrationUpgrade({ migrations, upTo, table })` applies an older migration prefix and then the latest migrations on PostgreSQL, returning live column names and exact PostgreSQL types. `assertModelColumns(columns, model, types)` checks those columns against the model's database fields and an explicit type map, failing with `ModelColumnMismatch` for missing, extra or wrongly typed columns. Upgrade checks reject populated custom ledgers before loading migrations, using the migration runner's identifier semantics.

## 0.1.0 - 2026-10-11

### Added

- `makePostgresTestLayer` prepares migrations and optional fixtures once in a PostgreSQL template and provides native services on a shared test database. `withTestTransaction` wraps harness setup, the body and scope finalizers in rollback, preserves nested `transact` savepoints, and discards commit-bound invalidations. `withIsolatedDatabase` clones the prepared template for real commits and drops the clone after the test. The Layer scope drops its shared database and template. Real PostgreSQL tests cover concurrency, row-lock release, failure and interruption, template reuse, second-connection commit visibility and resource cleanup.
