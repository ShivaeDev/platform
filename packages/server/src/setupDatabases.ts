import { Config, Console, Effect } from "effect";
import { prepareDatabases } from "@shivaedev/local-postgres/server/localPostgres.ts";

export const setupDatabases = Effect.fn("Server.setupDatabases")(function* () {
	const config = yield* Config.all({
		"DATABASE_URL": Config.String("DATABASE_URL"),
		"TEST_DATABASE_URL": Config.String("TEST_DATABASE_URL"),
	});
	yield* prepareDatabases([config.DATABASE_URL, config.TEST_DATABASE_URL]);
	const names = [config.DATABASE_URL, config.TEST_DATABASE_URL].map((url) => new URL(url).pathname.slice(1));
	yield* Console.log(`Databases ready: ${names.join(" and ")}`);
});
