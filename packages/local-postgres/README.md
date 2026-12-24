# @shivaedev/local-postgres

One PostgreSQL on your machine for the development and tests of all your apps, which a setup script starts without touching the data that is already there.

```ts
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { LOCAL_SERVER, prepareDatabases } from "@shivaedev/local-postgres/server/localPostgres.ts";

const setup = prepareDatabases([`${LOCAL_SERVER}/notes_dev`, `${LOCAL_SERVER}/notes_test`]);

NodeRuntime.runMain(setup.pipe(Effect.provide(NodeServices.layer)));
```

It starts PostgreSQL if none runs and makes the databases that are missing. A name may have small letters, digits and underscores. Run it as often as you like. Then run your migrations, for example with [`@shivaedev/sql`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#readme).

`emptyDatabase(url)` from the same file deletes a local database and makes it again. It fails while a program is connected.

## What the machine needs

Either Docker, or your own PostgreSQL 18 on port 55432 and `psql`. `LOCAL_SERVER` signs in as `postgres` with the password `postgres`. With Docker, the first run makes the container `development-postgres` and a volume of the same name for its data.

**An older or newer major version on that port is refused, never upgraded.** Your data stays as it is, and moving it to PostgreSQL 18 is up to you. Any 18.x is fine.

## Keep tests away from other databases

Check the URL before a test run that empties tables:

```ts
import { Config, Effect } from "effect";
import { assertLocalDatabase } from "@shivaedev/local-postgres/server/assertLocalDatabase.ts";

const testDatabase = Effect.gen(function* () {
	const url = yield* Config.String("TEST_DATABASE_URL");
	return yield* Effect.fromResult(assertLocalDatabase(url, ["notes_test"], ["55432", "5432"]));
});
```

It fails unless the URL is on this machine, has one of these names and uses one of these ports. 5432 is the usual port in CI; without the list only 55432 passes. `prepareDatabases` checks the machine and the port itself.

## Ask the database something

```ts
import { LOCAL_SERVER, sql } from "@shivaedev/local-postgres/server/localPostgres.ts";

const version = yield* sql(`${LOCAL_SERVER}/notes_dev`, "SHOW server_version");
```

This is for setup scripts and answers with text. The app itself uses its SQL client.

## Install

```sh
pnpm add --save-dev @shivaedev/local-postgres @effect/platform-node effect
```
