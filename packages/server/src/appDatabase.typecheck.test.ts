import { Migrator } from "effect/sql";
import { expectTypeOf } from "vitest";
import { type AppDatabaseOptions, appDatabase } from "#appDatabase.ts";

const omitted = { migrations: { loader: Migrator.fromRecord({}) } };
// @ts-expect-error Database construction requires a server-settings declaration.
appDatabase(omitted);
expectTypeOf(omitted).not.toExtend<AppDatabaseOptions>();
expectTypeOf({ ...omitted, postgresSettings: {} }).toExtend<AppDatabaseOptions>();
