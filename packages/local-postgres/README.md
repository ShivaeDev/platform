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

It starts PostgreSQL if none runs and makes the databases that are missing, as often as you run it. Then run your migrations. An app from create-app does all of this in `pnpm dev`.

`emptyDatabase(url)` from the same file **deletes a local database** and makes it again. `sql(url, query)` asks the database something from a setup script and answers with text.

## What the machine needs

Either Docker, or your own PostgreSQL 18 on port 55432 and `psql`. `LOCAL_SERVER` signs in as `postgres` with the password `postgres`. With Docker, the data is in a volume called `development-postgres`.

**An older or newer major version on that port is refused, never upgraded.** Your data stays as it is, and moving it to PostgreSQL 18 is up to you.

## Keep tests away from other databases

Check the URL before a test run that empties tables. This fails unless the URL is on this machine, has one of these names and uses one of these ports:

```ts
import { assertLocalDatabase } from "@shivaedev/local-postgres/server/assertLocalDatabase.ts";

yield* Effect.fromResult(assertLocalDatabase(url, ["notes_test"], ["55432", "5432"]));
```

5432 is the usual port in CI; without the list only 55432 passes. `postgresTestUrl` of [`@shivaedev/test-sql`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme) checks this by itself.

## Install

```sh
pnpm add --save-dev @shivaedev/local-postgres @effect/platform-node effect
```
