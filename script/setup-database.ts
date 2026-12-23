import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Effect } from "effect";
import { assertLocalDatabase } from "@shivaedev/local-postgres/server/assertLocalDatabase.ts";
import { LOCAL_SERVER, prepareDatabases } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { postgresTestEnvironment } from "#lib/postgresTestEnvironment.ts";

const setup = Effect.gen(function* () {
	const development = yield* Config.String("DATABASE_URL").pipe(Config.withDefault(`${LOCAL_SERVER}/platform_dev`));
	const tests = yield* postgresTestEnvironment;
	yield* Effect.fromResult(assertLocalDatabase(development, ["platform_dev"]));
	yield* prepareDatabases([development, ...Object.values(tests)]);
	yield* Effect.log("Local development and integration databases are ready.");
});

NodeRuntime.runMain(setup.pipe(Effect.provide(NodeServices.layer)));
