# @shivaedev/local-postgres

One PostgreSQL on your machine for the development and tests of all your apps, which a setup script starts without touching the data that is already there. An app that people install can also bring its own.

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

## Give an installed app its own PostgreSQL

`appPostgres` keeps a database in a folder of the app and runs PostgreSQL for as long as the scope is open:

```ts
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { appPostgres } from "@shivaedev/local-postgres/server/appPostgres.ts";
import { hostPostgresBinaries } from "@shivaedev/local-postgres/server/hostPostgresBinaries.ts";
import { migrateAppPostgres } from "@shivaedev/local-postgres/server/migrateAppPostgres.ts";

const app = Effect.gen(function* () {
	const postgres = yield* appPostgres({ dataDirectory: "/home/ada/.notes/postgres" });
	yield* migrateAppPostgres(postgres, migrate(postgres.connectionUrl));
	yield* serve(postgres.connectionUrl);
});

NodeRuntime.runMain(app.pipe(Effect.scoped, Effect.provide(hostPostgresBinaries()), Effect.provide(NodeServices.layer)));
```

`migrate` and `serve` are yours. Only programs of the same user on this machine can connect, because there is no network port.

`hostPostgresBinaries()` finds the PostgreSQL that is installed on the machine. Pass it a folder if you ship one with the app.

**Each start makes a backup before the migrations, and only the last five stay.** They are in `backups` inside the data folder. The backup from before a bad migration is gone after five more starts, so set `backupsToKeep` higher if people restart the app often. If the backup fails, the migrations do not run.

A data folder from another major version of PostgreSQL is refused with `AppPostgresVersionMismatch` and stays as it is. Think about the upgrade before you ship a newer PostgreSQL.

## Install

```sh
pnpm add --save-dev @shivaedev/local-postgres @effect/platform-node effect
```

For an installed app, leave out `--save-dev`.
