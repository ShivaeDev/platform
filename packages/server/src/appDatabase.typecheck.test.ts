import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { expectTypeOf } from "vitest";
import type { AppDescription } from "#AppDescription.ts";
import { type AppDatabaseOptions, appDatabase } from "#appDatabase.ts";
import { migrateApp } from "#migrateApp.ts";
import { webHost } from "#webHost.ts";
import { workerHost } from "#workerHost.ts";

const omitted = { migrations: { loader: Migrator.fromRecord({}) } };
// @ts-expect-error Database construction requires a server-settings declaration.
appDatabase(omitted);
expectTypeOf(omitted).not.toExtend<AppDatabaseOptions>();
expectTypeOf({ ...omitted, postgresSettings: {} }).toExtend<AppDatabaseOptions>();
expectTypeOf({ database: {} }).not.toExtend<AppDescription>();
// @ts-expect-error A web host requires a server-settings declaration.
webHost({ database: {} }, Effect.succeed({}));
// @ts-expect-error A worker host requires a server-settings declaration.
workerHost({ database: {} });
// @ts-expect-error A migration requires a server-settings declaration.
migrateApp({ database: {} });
