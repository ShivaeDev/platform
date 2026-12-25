# Setup

For a package that brings its own tables, and for a test server that runs out of something. An app takes its database from [its description](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md#story-kits).

## A package with its own tables

`makePostgresTestLayer` takes the package's migrations. `fixtures` runs once in each worker, after them, and every copy then has its rows; rows of a single story belong in a trait instead.

```ts
import { Effect } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";

export const testDatabase = postgresTestUrl("TEST_DATABASE_URL");

export const postgres = makePostgresTestLayer({
	url: testDatabase.url,
	migrations: { loader: Migrator.fromRecord({ "1_countries": countriesTable }), lockTimeout: "5 seconds" },
	fixtures: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		yield* sql`insert into countries ${sql.insert([{ code: "DE" }, { code: "FR" }])}`;
	}),
});
```

A kit takes `layer: postgres`, `runIf: testDatabase` and `around: withIsolatedDatabase`. Tables that are not made by migrations go into `initialize`, a function of the database's address that returns an Effect, in place of `migrations`.

Fixtures that need a client of their own, as Better Auth does, are a function of the database's address: `fixtures: (templateUrl) => …`. Acquire the client inside it, so that it closes before the first copy is made: PostgreSQL copies only a database that nobody uses.

## A package without migrations

When the engine creates its own tables, as a job queue does, take `emptyPostgres(url)` from `@shivaedev/test-sql/server/emptyPostgres.ts` as the kit's layer, with the same `around: withIsolatedDatabase`.

## Too many connections

Each worker has a pool for the shared database and one for every copy in use, of at most two connections each, and briefly one more to create or drop a database. The clients that the application opens come on top. PostgreSQL allows 100 by default, so four workers with one copy each are far below that.

When the server runs out, the failure says so and suggests `vitest run --maxWorkers=4`. If that is not enough, raise the server's limit.

Raise `maxConnections` when one test holds more connections at once than its pool has: two open transactions and a third connection that looks at their locks need three, and with two the test waits forever. A listener, a stream or an open transaction each keeps one.

## Cleaning up

A copy is dropped in the background after its test, and the end of the file waits for all of them. A test that must see it gone yields `(yield* PostgresTestDatabase).awaitCleanup` after the scope has closed. The database that the copies are made from stays for the worker's next file, so an app migrates once per worker. The next run on the same machine drops it, and whatever a killed run left behind. A copy that cannot be dropped fails the run.

## In a GitHub Actions job

There the layer turns off `fsync`, `full_page_writes` and `synchronous_commit` for the whole server before it creates its first database. The job throws the server away, so its data need not survive a power cut, and a slow disk no longer stops all tests at once. Only a superuser may change these settings, like `postgres` in the official image. With any other user, and anywhere else, the layer changes no server setting.

## The test server's address

`postgresTestUrl("TEST_DATABASE_URL")` reads the variable. Tests create and drop databases, so it accepts only a database on this machine: `localhost` or `127.0.0.1`, port 55432 or 5432, without a connection parameter that leads elsewhere. Any other address stops the test file while it loads, before anything connects, with a message that names the variable and not the address. Without the variable you still get a `url`, which no skipped test connects to, so the kit needs no case of its own. Platform's own `PLATFORM_<NAME>_TEST_DATABASE_URL` variables fall back to the local server of `@shivaedev/local-postgres`.
