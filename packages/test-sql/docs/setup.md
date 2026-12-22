# Setup

For someone whose test database needs more than the application's setup function. The [README](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md#story-kits) shows the usual case.

## Rows that every story needs

`fixtures` runs once, after the setup, and every copy then has its rows. Rows of a single story belong in a trait instead.

```ts
export const postgres = makePostgresTestLayer({
	...clientOptions({ url: testDatabase.url }),
	initialize: (templateUrl) => migrateDatabase(templateUrl),
	fixtures: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		yield* sql`insert into countries ${sql.insert([{ code: "DE" }, { code: "FR" }])}`;
	}),
});
```

Fixtures that need a client of their own, as Better Auth does, are a function of the database's address: `fixtures: (templateUrl) => …`. Acquire the client inside it, so that it closes before the first copy is made: PostgreSQL copies only a database that nobody uses.

## A package without migrations

When the engine creates its own tables, as a job queue does, take `emptyPostgres(url)` from `@shivaedev/test-sql/server/emptyPostgres.ts` as the kit's layer, with the same `around: withIsolatedDatabase`.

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
