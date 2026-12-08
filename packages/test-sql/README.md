# @shivaedev/test-sql

PostgreSQL tests should start from known data and leave it there. This package prepares migrations and fixtures once, wraps ordinary Effect tests in transactions that roll back, and clones the prepared database when a test needs real commits.

## Why you want this

Table cleanup couples tests to the order they run. A rollback test keeps its writes private and restores the prepared data when it ends:

```ts
effectApp("renames an item", function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`update items set name = 'Renamed' where id = 1`;
	expect(yield* sql`select name from items where id = 1`).toStrictEqual([{ name: "Renamed" }]);
});
```

The next test still sees the original name. Tests that must observe a committed write use a disposable database copied from the same starting data.

## Using it

### Prepare one fixture

`makePostgresTestLayer` creates an empty template and a migrated template through an administrative connection, runs either `migratePostgres` or the application's initializer followed by optional fixtures in the migrated template, then closes its preparation connections. It creates a shared test database from the migrated template and provides `SqlClient`, `PgClient`, `Reactivity` and `PostgresTestDatabase`. The templates remain closed and unchanged while tests run. Each isolated database copies the template it asks for; initialization and fixtures do not run again when cloning. Set `prepare: false` for a suite that needs only empty databases: preparation and fixtures are skipped.

The Layer's scope owns the template, shared database and their connections. `makeEffectIt` builds the Layer once for its worker fixture. Each test's wrapper owns the transaction or isolated database. Closing a test scope releases its connections and queues its database drop in the background. Closing the Layer waits for all queued drops. To wait earlier, run `PostgresTestDatabase.awaitCleanup` after the isolated scope ends; it waits for drops queued before that Effect starts and reports cleanup failures as SQL defects. The shared database and templates stay available; the administrative database named by `url` remains in place.

Define the tester in test support:

```ts
import { expect } from "vitest";
import { Effect } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { makeEffectIt } from "@shivaedev/test/adapters/makeEffectIt.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withTestTransaction } from "@shivaedev/test-sql/server/withTestTransaction.ts";

export const testDatabase = postgresTestUrl("TEST_DATABASE_URL");

const layer = makePostgresTestLayer({
	url: testDatabase.url,
	migrations: {
		lockTimeout: "5 seconds",
		loader: Migrator.fromRecord({
			"1_create_items": Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				yield* sql`create table items (id integer primary key, name text not null)`;
			}),
		}),
	},
	fixtures: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		yield* sql`insert into items values (1, 'Original')`;
	}),
});

export const { effectApp } = makeEffectIt({
	layer,
	clock: "live",
	around: withTestTransaction,
	makeHarness: () => Effect.void,
});
```

Declare each test with `effectApp.runIf(testDatabase)`, or pass `runIf: testDatabase` to a story kit, so it skips with a notice naming `TEST_DATABASE_URL` when the URL is missing; [Database faults](#database-faults) describes the gate in full. Use the application's migration loader in place of the example. `migrations` takes sql's `PostgresMigrationOptions`. Fixtures are an Effect with access to the native PostgreSQL services. Additional migration or fixture dependencies remain requirements of the Layer and must be supplied before passing it to the runner. Setup failures remain failures; acquired databases are dropped when the acquisition scope closes.

Fixtures can also be a `PostgresTestLoader`: a callback from the migrated template's redacted URL to a scoped Effect. Use it when a loader needs application options with its own pool, such as Better Auth's options. Acquire the pool in that Effect with `Effect.acquireRelease` and close it in the release action. The callback runs once during preparation, after migrations, with the native SQL services available. Its resources close before the first clone. For example, a loader using a separate native PostgreSQL client can be written as:

```ts
import * as PgClient from "@effect/sql-pg/PgClient";

const layer = makePostgresTestLayer({
	url,
	migrations: appMigrations,
	fixtures: (templateUrl) =>
		Effect.gen(function* () {
			const client = yield* PgClient.makeClient({ url: templateUrl });
			yield* client`create table app_fixture (name text not null)`;
			yield* client`insert into app_fixture values ('Original')`;
		}),
});
```

### Run the production initializer

Supply `initialize` instead of `migrations` when the application already owns its complete database setup:

```ts
const layer = makePostgresTestLayer({
	url: testDatabaseUrl,
	initialize: (templateUrl) => migrateDatabase(templateUrl),
});
```

Choose exactly one of `migrations` and `initialize`. The initializer is an Effect using the supplied `SqlClient`, `PgClient` and `Reactivity`, or a `PostgresTestLoader` receiving the template's redacted URL. It runs once against the migrated template and completes before fixtures and cloning. Its scoped resources close before cloning, and additional service requirements remain requirements of the Layer. Optional `fixtures` run afterward. Ordinary stories inherit the initialized schema and data; deployment stories can still select the empty template.

### Reuse the app's SQL name mapping

`PostgresTestOptions` accepts sql's native `transformQueryNames` and `transformResultNames`. Spread the same options returned by `clientOptions` that the app host uses; the test layer carries them into preparation, the shared database, `withIsolatedDatabase` and story clones:

```ts
const layer = makePostgresTestLayer({
	...appClientOptions,
	url: testDatabaseUrl,
	migrations: appMigrations,
});
```

Declare the mapping once in `appClientOptions`, for example with `clientOptions(config, { snakeCase: true })`. The test URL selects the administrative database independently of the app's database URL. Omitting transforms preserves SQL names.

### Budget PostgreSQL connections

Each database pool opens connections on demand, with a default maximum of two: the shared database can use two, and each active per-test or per-story clone can use another two. Preparation uses the same limit and closes before tests start. An administrative connection opens for one create or drop operation, and the worker closes it when that operation ends; idle workers keep no administrative connection. PostgreSQL counts a closed session against the role's connection limit and `max_connections` until its backend exits, a moment after the close returns, so it can still hold a slot when the worker opens its next connection. Set `maxConnections` on `makePostgresTestLayer` to override the limit for the suite's preparation, shared and isolated pools:

```ts
const layer = makePostgresTestLayer({
	url,
	migrations,
	maxConnections: 3,
});
```

Allow at least three shared connections when two tests hold transactions while a third connection inspects locks. A listener, stream or reserved transaction holds a pool slot until its scope closes; a suite that waits for more simultaneous reservations than its pool allows can stall. Additional clients that the application creates have their own connection budgets.

For `W` active workers with one fixture and at most `C` simultaneous clones each, allow up to `W × maxConnections × (1 + C)` pooled connections, plus one transient administrative connection per concurrent create/drop operation. Keep that slot free for a moment after each create or drop as well, while PostgreSQL ends the closed session. Add other application clients and leave room for PostgreSQL's reserved slots and other users of the server. With stock `max_connections = 100`, four workers with one clone each use at most 16 pooled connections at the default limit, plus transient administration connections. Vitest's default worker count depends on the machine; use this budget when a larger machine or concurrent stories can exceed the server's capacity.

Setup and the test wrappers report PostgreSQL's connection-limit failure (`53300`) with `max_connections` and a suggestion to try `vitest run --maxWorkers=4`. Reduce `maxConnections` or concurrent clones, or increase the server budget, if four workers still need too many connections. Other SQL failures retain their original errors.

### Ordinary tests: rollback

`around: withTestTransaction` wraps harness acquisition, the body and their scope finalizers. Success returns the body's value after rollback. Typed failures, defects and interruption also roll back and retain their failure kind. A nested `transact` uses the native savepoint path: a rejected nested write can roll back without losing earlier writes in the test. Commit-bound invalidations stay buffered and are discarded when the wrapping transaction rolls back.

A rollback test waiting for a pooled connection can be interrupted before a connection becomes available; it ends interrupted without running its body.

Tests may run concurrently on the shared database, with separate transaction connections. Other tests do not see uncommitted writes. PostgreSQL still enforces row locks and unique constraints: updates to the same keyed row, or inserts with the same unique key, can wait until the first test rolls back. Do not make tests wait for each other after acquiring conflicting locks. Use different keys or isolated databases when a scenario needs overlapping writes without that contention.

PostgreSQL sequence advances survive rollback. Avoid asserting exact generated sequence numbers on the shared database; use an isolated database when its sequence state must start from the template.

### Real commits: an isolated database

Use `withIsolatedDatabase` for after-commit effects, LISTEN/NOTIFY, advisory-lock scenarios that need independent connections, migration tests, or work through several connections. It runs without a wrapping transaction on its clone. Ordinary autocommit and `transact` commit for real, and the wrapper queues its clone for background cleanup when it finishes. The Layer waits for cleanup at the end of its scope.

An isolated block can live inside the rollback tester above:

```ts
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";

effectApp("commits in its own database", function* () {
	yield* withIsolatedDatabase(
		Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			yield* sql`update items set name = 'Committed' where id = 1`;
		}),
	);
});
```

The clone starts from the template, including the original fixtures, even if the shared database has changed. The outer rollback transaction belongs to a different native client and does not wrap the clone's work. To isolate harness acquisition and the entire body instead, define a tester with `around: withIsolatedDatabase`.

Inside an isolated block, `PostgresTestDatabase.url` names that clone. Use it to acquire additional native PostgreSQL connections in the block's scope. Native SQL services are replaced in the block's Context. A `defineService` declares `SqlClient` in `requires`, and its operations yield that client from the environment. The service Layer binds its declared dependencies for its lifetime, so application services acquired earlier keep their original database. Build application service Layers inside the isolated block to bind them to its SQL services; use `Layer.fresh` when reusing a Layer definition already acquired by the worker. Keep servers and background fibers in that scope so they finish before the database is dropped. Separate databases isolate database contents; external services and server capacity need separate planning.

Preparation, shared databases and clones use `sql`’s production `postgresLayer` and provide `PgPool`, `PgClient`, `SqlClient` and a database-local Reactivity service. Pool options (`applicationName`, `connectionTTL`, `idleTimeout`, `maxConnections` and `minConnections`) reach preparation, shared, clone and administration pools; SQL name transforms apply to application clients. The default maximum is two connections per pool. Clone connections close before their database is queued for deletion.

The pool acquired by `PostgresTestDatabase.clone` uses the live clock for housekeeping timers. Advancing a story's TestClock by months does not wake pool maintenance once per simulated minute; the story's own Effects still use its TestClock.

### Race stories

Use `raceWithLock` inside an isolated database, outside a wrapping transaction. In a controlled-clock story, set `clock: "test"` so catalog observations advance the story clock between reads. Supply the native SQL Effect that takes a row, table or transaction advisory lock, and one Effect per competing call. The helper holds the lock in a separate transaction, starts the calls, and waits until PostgreSQL's blocker graph contains every contender before releasing the holder. Each contender's statements start with a `/* raceWithLock <holder pid>.<index> */` comment, so the helper counts only its own contenders and another session waiting on the holder does not hold up the release. When the contenders' SQL runs on other fibers, such as an HTTP server's handlers, the tag cannot reach it; set `count: "every blocked session"` to release once the holder blocks as many sessions as there are effects, and keep other waiters out of that database. Other lock-taking work in that database can still queue ahead of the contenders and change who wins, and the helper needs at least `effects.length + 1` pool connections. Contenders keep their own transaction and service conventions.

```ts
import { raceWithLock } from "@shivaedev/test-sql/server/raceWithLock.ts";

const results = yield* raceWithLock({
	lock: sql`lock table items in share mode`,
	effects: [claimLastPlace(), claimLastPlace(), claimLastPlace()],
});
expect(results.filter(Result.isSuccess)).toHaveLength(1);
expect(results.filter(Result.isFailure).map((result) => result.failure)).toStrictEqual(["full", "full"]);
```

`claimLastPlace` is the application's guarded write, failing with the typed `"full"` value when no place remains; `Result` is Effect's native `Result` module. Results stay in input order, including each call's typed failure. The holder rolls back by default, discarding any writes in `lock`; set `release: "commit"` when a contender must observe the holder's committed write. `timeout` accepts an Effect duration, five seconds by default, and bounds each phase on its own: acquiring the holder's connection and taking the lock share one deadline and fail with `TimeoutError`, as does the contenders' finish after release. When a contender finishes while the holder still holds the lock, it never queued on it: once every other contender has finished too or is blocked, the race fails with `FinishedBeforeBlocking`, whose `finished` lists those contenders' indexes and whose `blocked` counts the contenders blocked behind the holder. Contenders that neither finish nor all block fail with `NeverSettled` from `observeUntil` when the wait's deadline passes, naming how many blocked at the last read. The wait for blocked contenders uses live time by default; `clock: "test"` advances the controlled clock between catalog reads and bounds the wait on that clock. Defects and interruption retain their native failure kind, and the helper's scope owns the holder and competing fibers.

### Wait for PostgreSQL state that sends no notification

Use `waitForHeldLock` to wait for a named advisory lock, including one taken by a separately launched process. Names use `hashtextextended(key, 0)`, matching sql's string advisory keys. Pass `applicationName` to restrict the holder to the PostgreSQL application name assigned to that process. Use `waitForBlockedSessions` with a holder's PostgreSQL backend PID to wait for another session directly blocked behind it; this also works for row and table locks:

```ts
import { waitForHeldLock } from "@shivaedev/test-sql/server/waitForHeldLock.ts";
import { waitForBlockedSessions } from "@shivaedev/test-sql/server/waitForBlockedSessions.ts";

for (const holder of yield* waitForHeldLock("notes:migrate", { applicationName: "migration" })) {
	yield* waitForBlockedSessions(holder.pid);
}
```

Both observations return the matching sessions as `{ pid: number }` rows and restrict matches to the current database. They accept the `observeUntil` timing options below and fail with `NeverSettled` when the state does not arrive. A queued advisory lock request does not count as a held lock.

PostgreSQL announces no change to its catalog views: a session leaving `pg_stat_activity` or a backend starting to wait on a lock happens without a signal. `observeUntil` is the one poll for such state. It repeats one read, returns the value once `settled` holds for `stableReads` reads in a row, and uses live time by default. Set `clock: "test"` to advance the controlled story clock by `every` between reads and measure `within` on that clock. Each read still queries PostgreSQL; clock advancement never substitutes for the required catalog state:

```ts
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";

const sessions = sql<{ count: number }>`select count(*)::int as count from pg_stat_activity
	where application_name = ${applicationName}`.pipe(Effect.map(([row]) => row?.count ?? 0));
yield* observeUntil(sessions, (count) => count === 0, "the app's sessions to close");
```

Options are `every` (default 25 milliseconds between reads), `within` (default 5 seconds) and `stableReads` (default 2). A count that reaches zero and rises again restarts the run of agreeing reads instead of being accepted. When `within` runs out the Effect fails with a typed `NeverSettled`, whose `last` holds the last value as an `Option` and whose message reads like `Timed out after 1s waiting for the app's sessions to close: 40 reads, last value 1`. Use it only for state PostgreSQL does not announce; wait on the engine's own signals everywhere else.

### Choose an empty database per story or trait

The default clone is migrated. A first-deploy or upgrade block can select the empty template from the same Layer:

```ts
yield* withIsolatedDatabase(Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  expect(yield* sql`select table_name from information_schema.tables where table_schema = 'public'`).toStrictEqual([]);
}), { template: "empty" });
```

For a `test-story` kit, acquire `storyDatabase()` in `create`. It returns a controller with `select(template)` and a scoped `acquire` Effect. A database stage applies the selection traits, then its `after` hook returns the clone's native service Context. Test-story provides that Context to later stages and the story body, so application Layers capture the selected database when they start:

```ts
import { Layer } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { storyDatabase } from "@shivaedev/test-sql/server/storyDatabase.ts";

const app = storyKit({
	name: "application",
	layer: databaseLayer,
	create: () => storyDatabase(),
	stages: ["database", "app", "data"],
	after: {
		database: (database) => database.acquire,
		app: () => Layer.build(appLayer),
	},
	verbs: appVerbs,
});

const firstDeployment = app.trait("database", "the app starts before its first deployment", (database) => {
	database.select("empty");
});
```

`databaseLayer` is the Layer from `makePostgresTestLayer`, and `appLayer` and `appVerbs` belong to the application. A story with `firstDeployment` starts empty; stories without it keep the migrated default. Set `storyDatabase({ template: "empty" })` to change the kit's default, and use `select("migrated")` for a story that needs the prepared schema and fixtures. Apply selection traits in the database stage before its acquisition hook runs. Do not also set `around: withIsolatedDatabase`, which would create a clone before the selection traits run.

The story's Scope closes application resources and clone connections before queuing the clone's drop, including after failure. The worker Layer waits for queued drops when its scope closes.

Both selections copy a closed PostgreSQL template with `CREATE DATABASE ... TEMPLATE`; neither selection executes migrations or fixture loaders. The amount of preparation work does not add per-clone migration or loader work. PostgreSQL still has to copy the template's stored data.

### Test a backfill against existing rows

A backfill needs rows in the old schema. Prepare an empty template with the application's own `PostgresMigrationOptions`, then use `migrationSteps` inside `withIsolatedDatabase`. `migrateTo` accepts the migration name as written without a file extension (`"001_create_contacts"`), its unpadded form (`"1_create_contacts"`), or its bare numeric id (`1`, `"1"` or `"001"`). It commits migrations through that target; seed rows with the native SQL client, then yield `migrateToLatest` to apply the remaining migrations on the same database.

This example uses an application loader whose `001_create_contacts` migration creates `contacts(id, email)`, `002_backfill_emails` creates `emails(contact_id, address)` and copies the contact email addresses into it, and `003_drop_email` drops `contacts.email`:

```ts
import { migrationSteps } from "@shivaedev/test-sql/server/migrationSteps.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { appMigrations } from "./migrations.ts";

const migrationLayer = makePostgresTestLayer({
	url,
	migrations: appMigrations,
	prepare: false,
});

const { effectApp: migrationTest } = makeEffectIt({
	layer: migrationLayer,
	clock: "live",
	around: withIsolatedDatabase,
	makeHarness: () => migrationSteps(appMigrations),
});

migrationTest("preserves contact emails in the new table", function* (steps) {
	yield* steps.migrateTo("001_create_contacts");
	const sql = yield* SqlClient.SqlClient;
	yield* sql`insert into contacts (id, email) values (1, 'alice@example.test')`;
	yield* steps.migrateToLatest;
	expect(yield* sql`select contact_id, address from emails`).toStrictEqual([{ contact_id: 1, address: "alice@example.test" }]);
});
```

The helper resolves the loader once and uses `migratePostgres` for each step, preserving its ledger table and lock timeout. `migrateTo` applies only numbered migrations through the target, even when the target is the last migration: it runs no current-schema components and records no release. `migrateToLatest` applies the remaining migrations, runs the configured components and records the configured release. Unknown or ambiguous targets fail with a typed `MigrationError` that names the requested target. Moving behind an already applied migration and running inside a wrapping transaction also fail with `MigrationError`. Loader dependencies, including `Scope`, remain requirements of `migrationSteps`; its resources live until the caller's scope closes. Use the returned steps inside that database's scope. SQL and loader failures retain their failure channels.

For test-story, use the same Layer and `around: withIsolatedDatabase`, acquire `migrationSteps(appMigrations)` in the kit's `create`, and let schema and data traits call `migrateTo` and seed native SQL. A verb can yield `migrateToLatest` before the story asserts the backfilled rows.

### Read a table's columns

`tableColumns(table)` reads the current database through its native `SqlClient`, without running or requiring migrations. It returns live column names and PostgreSQL `format_type` strings in column-name order, excluding dropped columns. Names remain as stored, even when the client transforms result names.

```ts
import { tableColumns } from "@shivaedev/test-sql/server/tableColumns.ts";

const columns = yield* tableColumns("items");
```

For a schema-qualified or quoted relation, pass PostgreSQL relation syntax, such as `'public."Items"'`.

### Check upgrades against the current model

A fresh-database test cannot prove that older databases upgrade to the current model. Run `migrationUpgrade` in a disposable database with an empty migration ledger, outside a wrapping transaction. It resolves the application's loader once and commits only numbered migrations through the existing `upTo` id, without components or a release. It then applies the remaining migrations through `migratePostgres`, including the configured current-schema components and release. It returns the target table's column names and PostgreSQL `format_type` strings, including type modifiers such as `numeric(10,2)`; dropped columns are excluded.

```ts
import { assertModelColumns } from "@shivaedev/test-sql/server/assertModelColumns.ts";
import { migrationUpgrade } from "@shivaedev/test-sql/server/migrationUpgrade.ts";

const columns = yield* migrationUpgrade({
  migrations: appMigrations,
  upTo: 1,
  table: "items",
});
yield* assertModelColumns(columns, Item, {
  id: "integer",
  name: "text",
  price: "numeric(10,2)",
});
```

Use `prepare: false` when preparing the test Layer, and `withIsolatedDatabase` for the upgrade test. The helper requires the native `SqlClient`; loader dependencies remain Effect requirements. Unknown starting ids, populated ledgers and wrapping transactions fail with `MigrationError`. Native loader and SQL failures retain their failure channel.

With a PostgreSQL client in the current Context, the assertion compares names through that client's query and result name transforms and reports problems in model field terms. Without a client or configured transforms it compares literal names.

The assertion uses the SQL `Model`'s selected database fields, including generated ids and excluding JSON-only fields. Supply an exact PostgreSQL type for every field: schemas such as `Schema.Number` do not determine whether storage is `integer`, `numeric` or `double precision`. It fails with a typed `ModelColumnMismatch` containing all detected missing, extra and wrongly typed column problems. The type map is checked against the model both by TypeScript and at runtime. This check covers names and types; it does not check defaults, nullability, constraints or application data transformations.

### Database faults

`disconnectProxy` from `@shivaedev/test-sql/server/disconnectProxy.ts` acquires a loopback TCP proxy in the current Effect scope. Give its `url` to the application database client. `disconnect()` cuts existing connections, `setReachable(false)` also refuses new connections, and `setResponsive(false)` stalls traffic until `setResponsive(true)` resumes it. Closing the scope destroys the sockets and closes the listener.

For teardown stories, pass `{ holdDisconnects: true }`: yielding `disconnecting` waits for the first upstream disconnect, yielding `allHeld` waits until every upstream has disconnected, and `release()` forwards the held acknowledgements. For LISTEN health stories, `{ dropNotifications: true }` filters PostgreSQL notifications while other SQL traffic continues; yielding `dropped` waits for a filtered notification. Each signal is an `Effect<void>` that completes at once after its event has happened, so a story may yield it before or after the event.

`emptyPostgres(url)` from `@shivaedev/test-sql/server/emptyPostgres.ts` takes the consumer's redacted PostgreSQL URL and provides an empty migration template. Use it with `withIsolatedDatabase` for kits that initialize their own schema. Select the URL and gate the kit with `postgresTestUrl(name)` from `@shivaedev/test-sql/server/adapters/postgresTestUrl.ts`, which returns `{ url, configured, requirement }` through Effect Config. `url` is always a redacted URL, so a kit builds its database Layer the same way whether the URL is set or not. An absent or empty URL returns `configured: false` and a placeholder `url` that the kit's skipped stories never connect to, except for Platform's own `PLATFORM_<NAME>_TEST_DATABASE_URL` names, which fall back to the database `platform_test_<name>` on the local PostgreSQL server of `@shivaedev/local-postgres`, so a focused run needs no setup. Pass the whole result as the kit's `runIf`, as in `runIf: postgresTestUrl("TEST_DATABASE_URL")`: a kit that skips then prints one line naming itself and the variable, such as `notes skipped: set TEST_DATABASE_URL to run it against PostgreSQL`. When `CI` is nonempty, an absent URL fails instead of skipping: the call throws `PostgreSQL kit not run in CI: set TEST_DATABASE_URL to run it against PostgreSQL. CI never skips it, because a skipped test proves nothing.` while Vitest collects the spec file, so the failure names the spec file rather than the kit.

### API

Import each name from the module that defines it. The package has no root entry. Every source module is available through its `.ts` subpath.

| Module                                                   | Exports                                                                                                                                                                                                                                                     |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@shivaedev/test-sql/server/postgres.ts`                 | `makePostgresTestLayer({ url, migrations?, initialize?, fixtures?, applicationName?, connectionTTL?, idleTimeout?, maxConnections?, minConnections?, prepare?, transformQueryNames?, transformResultNames? })`, `PostgresTestOptions`, `PostgresTestLoader` |
| `@shivaedev/test-sql/server/withTestTransaction.ts`      | `withTestTransaction(effect)`                                                                                                                                                                                                                               |
| `@shivaedev/test-sql/server/withIsolatedDatabase.ts`     | `withIsolatedDatabase(effect, { template? }?)`                                                                                                                                                                                                              |
| `@shivaedev/test-sql/server/storyDatabase.ts`            | `storyDatabase({ template? }?)` returning `{ select(template), acquire }`                                                                                                                                                                                   |
| `@shivaedev/test-sql/server/database.ts`                 | `PostgresTestDatabase`, `PostgresTestDatabaseService`, `PostgresTestServices`, `PostgresTestTemplate`                                                                                                                                                       |
| `@shivaedev/test-sql/server/migrationSteps.ts`           | `migrationSteps(appMigrations)` returning `{ migrateTo(name), migrateToLatest }`                                                                                                                                                                            |
| `@shivaedev/test-sql/server/migrationUpgrade.ts`         | `migrationUpgrade({ migrations, upTo, table })`, `MigrationUpgradeOptions`                                                                                                                                                                                  |
| `@shivaedev/test-sql/server/tableColumns.ts`             | `tableColumns(table)`, `PostgresColumn`                                                                                                                                                                                                                     |
| `@shivaedev/test-sql/server/assertModelColumns.ts`       | `assertModelColumns(columns, model, types)`, `ModelColumnMismatch`                                                                                                                                                                                          |
| `@shivaedev/test-sql/server/observeUntil.ts`             | `observeUntil(read, settled, waitingFor, { clock?, every?, within?, stableReads? }?)`, `NeverSettled`, `ObserveOptions`                                                                                                                                     |
| `@shivaedev/test-sql/server/adapters/postgresTestUrl.ts` | `postgresTestUrl(name)` returning `{ url, configured, requirement }`, `PostgresTestUrl`                                                                                                                                                                     |

`url` is a redacted PostgreSQL URL for an existing administrative database. `PostgresTestDatabase` supplies the current database's redacted `url`, an `awaitCleanup: Effect<void>` drain, a scoped `isolated` Effect that acquires a migrated clone's service Context, and `clone(template)` for an explicit `"empty"` or `"migrated"` choice. With `prepare: false`, both choices are empty. Prefer `withIsolatedDatabase` to acquire and release that Context around a test. Wrappers retain the body's result, failures and unmet service requirements, with native `SqlError` added for acquisition or transaction failures. Cleanup failures surface as SQL defects when the Layer closes. Drops that fail with connection exhaustion (SQLSTATE `53300`) retry every 100 ms of live time for up to 300 retries, even while a test clock is paused; if capacity does not return, the SQL defect remains visible. Startup sweeps databases left by dead processes on the same host and databases from the older unowned naming format. Databases owned by live processes or another host are retained, so local parallel workers keep their databases. Use the same host to reclaim its abandoned databases.

### Install and setup

```sh
pnpm add --save-dev @shivaedev/test-sql @shivaedev/test @effect/sql-pg @effect/vitest effect vitest
```

`@effect/sql-pg` and `effect` are peer dependencies; `@shivaedev/test` supplies the `makeEffectIt` runner the examples use. The package requires Node.js 24 or later. The PostgreSQL role must be able to create and drop databases; use a dedicated test server. PostgreSQL 13 or later supports the forced database drops used for cleanup. The migrations and fixtures must complete their work during preparation; their scoped resources are closed before cloning.
