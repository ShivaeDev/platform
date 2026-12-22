# Setup

For someone who connects an application's own database setup to its tests. The [README](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md#prepare-one-fixture) shows the usual case.

## The application sets up its own database

An application that starts from an `AppDescription` needs nothing from this page: [`appTestDatabase(app)`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-apps-database) runs its migrations and takes its column names.

Any other setup that connects by itself goes into `initialize`, a function of the prepared database's URL, in place of `migrations`:

```ts
const layer = makePostgresTestLayer({
	url: testDatabase.url,
	initialize: (templateUrl) => migrateDatabase(templateUrl),
});
```

It runs once, before the fixtures. A story about the first deployment can still start from the empty database.

## Fixtures that bring their own pool

`fixtures` is an Effect on the prepared database. When it needs a client of its own, as Better Auth does, make it a function of the database's URL and acquire the client inside:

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

The client closes before the first copy is made, because PostgreSQL copies only a database that nobody uses.

`prepare: false` leaves out migrations and fixtures, for a file whose tests all start empty. A kit whose engine creates its own schema takes `emptyPostgres(url)` from `@shivaedev/test-sql/server/emptyPostgres.ts` as its layer, with `around: withIsolatedDatabase`, so that each story gets an empty database.

## The app's column names

Spread the options that the app's own client gets, so that the tests map names as the host does:

```ts
const layer = makePostgresTestLayer({
	...clientOptions(config, { snakeCase: true }),
	url: testDatabase.url,
	migrations: appMigrations,
});
```

## Too many connections

Each worker has a pool for the shared database and one for every copy in use, of at most two connections each, and briefly one more to create or drop a database. The clients that the application opens come on top. PostgreSQL allows 100 by default, so four workers with one copy each are far below that.

When the server runs out, the failure says so and suggests `vitest run --maxWorkers=4`. If that is not enough, raise the server's limit.

Raise `maxConnections` when one test holds more connections at once than its pool has: two open transactions and a third connection that looks at their locks need three, and with two the test waits forever. A listener, a stream or an open transaction each keeps one.

## Cleaning up

A copy is dropped in the background after its test, and the end of the file waits for all of them. A test that must see it gone yields `(yield* PostgresTestDatabase).awaitCleanup` after the scope has closed. Databases that a killed run left behind are dropped by the next run on the same machine. A copy that cannot be dropped fails the run.

## In a GitHub Actions job

There the layer turns off `fsync`, `full_page_writes` and `synchronous_commit` for the whole server before it creates its first database. The job throws the server away, so its data need not survive a power cut, and a slow disk no longer stops all tests at once. The user in `url` must be a superuser there, like `postgres` in the official image. Anywhere else the layer changes no server setting.

## The test server's address

`postgresTestUrl("TEST_DATABASE_URL")` reads the variable. Tests create and drop databases, so it accepts only a database on this machine: `localhost` or `127.0.0.1`, port 55432 or 5432, without a connection parameter that leads elsewhere. Any other address stops the test file while it loads, before anything connects, with a message that names the variable and not the address. Without the variable you still get a `url`, which no skipped test connects to, so the kit needs no case of its own. Platform's own `PLATFORM_<NAME>_TEST_DATABASE_URL` variables fall back to the local server of `@shivaedev/local-postgres`.
