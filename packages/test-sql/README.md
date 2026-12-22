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

## Choose how a test keeps its writes apart

`makePostgresTestLayer` prepares the database once per test file worker: it runs the application's migrations and the fixtures in a template and copies that. From then on a test has two ways:

| The test                                                                                                      | Use                                                          | What happens to its writes                           |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------- |
| Works on one connection, such as a repository's                                                               | [`withTestTransaction`](#ordinary-tests-rollback)            | They roll back                                       |
| Runs a whole app, listens to `NOTIFY`, acts after a commit, migrates, or lets connections wait for each other | [`withIsolatedDatabase`](#real-commits-an-isolated-database) | They commit in a copy of its own, dropped afterwards |

A story kit that runs the app uses the second. Its [own section](#story-kits) shows where the database goes.

## Prepare one fixture

Define the tester in `test-support/`:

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

Use the application's own migrations in place of the example. Declare each test with `effectApp.runIf(testDatabase)`. A story kit takes the same value as `runIf: testDatabase`. Without `TEST_DATABASE_URL` the test is then skipped and says so in one line. In CI it fails instead, because a skipped test proves nothing.

The URL names a database that exists. Everything is prepared in databases beside it, and that one stays as it is. An application that brings its own setup, name mapping or pool sizes finds them on the [setup page](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/setup.md).

## Ordinary tests: rollback

`around: withTestTransaction` wraps the test and rolls back however it ends. A `transact` inside becomes a savepoint, so a refused write can roll back alone.

- Nothing commits, so nothing that waits for a commit happens: no `NOTIFY` and no published change.
- Tests may run beside each other, but PostgreSQL still locks. Two tests that write the same row or the same unique key wait for each other, so give them different keys.
- Sequences do not roll back. Do not assert a generated number.

## Real commits: an isolated database

`withIsolatedDatabase` gives its Effect a fresh copy of the prepared database, whose writes commit:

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

It works inside a rollback test, as here, or around a whole tester with `around: withIsolatedDatabase`. `{ template: "empty" }` as a second argument gives a database without schema, as before the first deployment.

- Build the application's services inside it. A service that was built outside keeps its earlier database. When the same Layer is also provided around the block, wrap it in `Layer.fresh` inside, or Effect hands you the one from outside.
- Keep servers and background work in its scope, so that they stop before the database is dropped.
- `PostgresTestDatabase` inside it has the `url` of the copy, for a connection of your own.

## Story kits

A kit takes the database in a stage of its own, so that the app starts on it:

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

`databaseLayer` comes from `makePostgresTestLayer`. A story with the trait starts empty, and every other one with the migrated schema and the fixtures. Do not set `around: withIsolatedDatabase` as well: it copies a database before the traits can choose. A kit whose stories all start alike needs no `storyDatabase` and takes `around: withIsolatedDatabase`.

## When a story needs more

| Your story                                                                           | Read                                                                                                             |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Has an app with its own initializer, snake case names or many connections            | [Setup](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/setup.md)                         |
| Lets several calls compete for one row, or waits for something PostgreSQL only shows | [Races and waiting](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/races-and-waiting.md) |
| Moves existing rows to a new schema                                                  | [Backfills](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/backfills.md)                 |
| Loses its database, or finds it slow                                                 | [Database faults](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/faults.md)              |

To compare a table with what the code expects, `tableColumns("items")` from `@shivaedev/test-sql/server/tableColumns.ts` reads its columns and their types from the live database.

## Install and limits

```sh
pnpm add --save-dev @shivaedev/test-sql @shivaedev/test @effect/sql-pg @effect/vitest effect vitest
```

Every module is imported by its own `.ts` path. PostgreSQL must be version 13 or later, and the role must be able to create and drop databases, so use a server for tests alone.
