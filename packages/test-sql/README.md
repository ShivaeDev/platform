# @shivaedev/test-sql

Stories that run on real PostgreSQL. Your migrations run once for a spec file, every story starts from the same data, and nothing that one story writes reaches the next.

## Story kits

Give the kit a database as its `layer`, and give each story a copy of it with `around`:

```ts
import { Effect } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const testDatabase = postgresTestUrl("TEST_DATABASE_URL");

const database = makePostgresTestLayer({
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
		yield* sql`insert into items values (1, 'Bread')`;
	}),
});

export const shop = storyKit({
	name: "shop",
	around: withIsolatedDatabase,
	layer: database,
	runIf: testDatabase,
	stages: ["items"],
	create: () => SqlClient.SqlClient,
	verbs: (sql, story) => ({
		renames: Effect.fn("Shop.renames")(function* (id: number, name: string) {
			story.tell(`item ${id} is renamed to ${name}`);
			yield* sql`update items set name = ${name} where id = ${id}`;
		}),
		items: () => sql`select name from items order by id`,
	}),
});
```

```ts
shop.it("an item has its new name", [], function* ({ items, renames }) {
	yield* renames(1, "Rye bread");

	expect(yield* items()).toStrictEqual([{ name: "Rye bread" }]);
});
```

Take the application's own migrations in place of the example. `fixtures` holds what every story needs, and a story's own rows come from its traits. An app with its own setup function, snake case names or many connections finds its options on the [setup page](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/setup.md).

`TEST_DATABASE_URL` names an existing database on this machine. The tests work in databases beside it and leave that one as it is. Without the variable, `runIf` skips the stories and says so; in CI they fail instead.

### Some stories start on an empty database

A story about the first deployment needs a database without your schema. Let a trait choose, in a stage before the one that starts the app:

```ts
import { Layer } from "effect";
import { storyDatabase } from "@shivaedev/test-sql/server/storyDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const app = storyKit({
	name: "application",
	layer: database,
	create: () => storyDatabase(),
	stages: ["database", "app", "data"],
	after: {
		database: (chosen) => chosen.acquire,
		app: () => Layer.build(appLayer),
	},
	verbs: appVerbs,
});

const firstDeployment = app.trait("database", "the app starts before its first deployment", (chosen) => {
	chosen.select("empty");
});
```

Leave out `around: withIsolatedDatabase` here: it would copy a database before the trait can choose.

## Real commits: an isolated database

`withIsolatedDatabase` commits for real, in a copy that is dropped afterwards. An app with its server and its worker needs that, and so does everything that waits for a commit, such as `NOTIFY` or a published change.

It also wraps a single Effect inside a test, and `{ template: "empty" }` as a second argument gives a database without your schema:

```ts
yield* withIsolatedDatabase(firstMigration, { template: "empty" });
```

- Build the app's services inside it. A service that was built outside still writes to the other database. When the same Layer is provided outside as well, wrap it in `Layer.fresh`, or Effect hands you the one from outside.
- `PostgresTestDatabase` inside it has the `url` of the copy, for a connection of your own.

## Ordinary tests: rollback

A repository that works on one connection can take `around: withTestTransaction`, from `@shivaedev/test-sql/server/withTestTransaction.ts`, in the same kit. It saves the copy: the story runs in a transaction that rolls back, and a `transact` inside becomes a savepoint.

- Nothing commits, so no `NOTIFY` and no published change ever comes.
- Stories that run at the same time wait for each other when they write the same row or unique key. Give them different keys.
- Sequences do not roll back, so do not expect a certain generated number.

## When a story needs more

| Your story                                                             | Read                                                                                                             |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Lets several calls compete for one row, or waits for a PostgreSQL lock | [Races and waiting](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/races-and-waiting.md) |
| Moves existing rows to a new schema                                    | [Backfills](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/backfills.md)                 |

`tableColumns("items")` from `@shivaedev/test-sql/server/tableColumns.ts` reads a table's columns and their types, to compare them with what the code expects.

## Install

An application gets this package with `@shivaedev/test-story`. A library adds it itself:

```sh
pnpm add --save-dev @shivaedev/test-sql @shivaedev/test-story @effect/sql-pg @effect/vitest effect vitest
```

PostgreSQL must be version 13 or later, and its role must be able to create and drop databases.
