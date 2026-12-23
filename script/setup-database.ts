import { Config, Effect } from "effect";
import { assertLocalDatabase } from "@shivaedev/local-postgres/server/assertLocalDatabase.ts";
import { LOCAL_SERVER, prepareDatabases } from "@shivaedev/local-postgres/server/localPostgres.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { postgresTestEnvironment } from "#lib/postgresTestEnvironment.ts";

defineScript(import.meta, {
	run: () =>
		Effect.gen(function* () {
			const development = yield* Config.String("DATABASE_URL").pipe(Config.withDefault(`${LOCAL_SERVER}/platform_dev`));
			const tests = yield* postgresTestEnvironment;
			yield* Effect.fromResult(assertLocalDatabase(development, ["platform_dev"]));
			yield* prepareDatabases([development, ...Object.values(tests)]);
			yield* Effect.log("Local development and integration databases are ready.");
		}),
});
