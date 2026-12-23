import { Config, Console, Effect } from "effect";
import { Command, Flag } from "effect/cli";
import { emptyDatabase, prepareDatabases } from "@shivaedev/local-postgres/server/localPostgres.ts";

const fresh = Flag.Boolean("fresh").pipe(
	Flag.withDefault(false),
	Flag.withDescription("Delete the data in the development database, the one that DATABASE_URL names"),
);

const setup = Command.make(
	"db:setup",
	{ fresh },
	Effect.fn("Server.setupDatabases")(function* (options) {
		const config = yield* Config.all({
			"DATABASE_URL": Config.String("DATABASE_URL"),
			"TEST_DATABASE_URL": Config.String("TEST_DATABASE_URL"),
		});
		yield* prepareDatabases([config.DATABASE_URL, config.TEST_DATABASE_URL]);
		const [development, tests] = [config.DATABASE_URL, config.TEST_DATABASE_URL].map((url) => new URL(url).pathname.slice(1));
		if (options.fresh) {
			yield* Console.log(`Emptying the development database ${development}`);
			yield* emptyDatabase(config.DATABASE_URL);
			yield* Console.log(`${development} is empty. Run pnpm migrate and then pnpm db:seed to bring the demo data back.`);
		}
		yield* Console.log(`Databases ready: ${development} and ${tests}`);
	}),
).pipe(Command.withDescription("Create the databases that DATABASE_URL and TEST_DATABASE_URL name, if they are missing"));

export function setupDatabases() {
	return Command.run(setup, { version: "" });
}
