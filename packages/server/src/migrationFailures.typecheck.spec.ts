import { Data, Effect, Layer } from "effect";
import { Migrator } from "effect/sql";
import { expectTypeOf } from "vitest";
import { appDatabase } from "#appDatabase.ts";
import { appModules } from "#appModules.ts";
import { migrateApp } from "#migrateApp.ts";
import { webHost } from "#webHost.ts";
import { workerHost } from "#workerHost.ts";

class ComponentUnavailable extends Data.TaggedError("ComponentUnavailable")<{ readonly message: string }> {}

const unavailable = Effect.fail(new ComponentUnavailable({ message: "unavailable" }));
const migrations = {
	components: [{ apply: unavailable, name: "storage", pending: unavailable }],
	loader: Migrator.fromRecord({}),
};
const app = {
	database: { settings: {} },
	jobs: { client: Layer.empty, runIn: "worker" },
	modules: appModules([{ migrations, name: "storage" }]),
} as const;
const database = appDatabase({ migrations, postgresSettings: {} });
const web = webHost(app, Effect.succeed({}));
const worker = workerHost(app);
const migration = migrateApp(app);

expectTypeOf<Extract<Layer.Error<typeof database>, ComponentUnavailable>>().toEqualTypeOf<ComponentUnavailable>();
expectTypeOf<Extract<Layer.Error<typeof web>, ComponentUnavailable>>().toEqualTypeOf<ComponentUnavailable>();
expectTypeOf<Extract<Layer.Error<typeof worker>, ComponentUnavailable>>().toEqualTypeOf<ComponentUnavailable>();
expectTypeOf<Extract<Effect.Error<typeof migration>, ComponentUnavailable>>().toEqualTypeOf<ComponentUnavailable>();
