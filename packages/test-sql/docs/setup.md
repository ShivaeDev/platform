# A package with its own tables

An app takes its database from [its description](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#story-kits). A package names its migrations itself, with `makePostgresTestLayer`. `fixtures` runs once in each worker, after them, and every copy then has its rows; rows of a single story belong in a trait instead.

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

A kit takes `layer: postgres`, `runIf: testDatabase` and `around: withIsolatedDatabase`.

- Tables that are not made by migrations go into `initialize`, a function of the database's address that returns an Effect, in place of `migrations`.
- When the engine creates its own tables, as a job queue does, take `emptyPostgres(url)` from `@shivaedev/test-sql/server/emptyPostgres.ts` as the layer.
- Fixtures that need a client of their own, as Better Auth does, are also a function of the address. Acquire the client inside it, so that it closes before the first copy is made: PostgreSQL copies only a database that nobody uses.

**A test that holds more connections at once than its pool has waits forever.** The pool has two. Two open transactions and a third connection that looks at their locks need `maxConnections: 3`; a listener, a stream or an open transaction each keeps one.
