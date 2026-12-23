import { Effect, Schedule } from "effect";
import { localDatabase } from "#server/assertLocalDatabase.ts";
import { clientConnection } from "#server/clientConnection.ts";
import { databaseToPrepare } from "#server/databaseToPrepare.ts";
import { LocalPostgresError } from "#server/LocalPostgresError.ts";
import { sqlInContainer, startContainer } from "#server/localContainer.ts";
import { PostgresVersionMismatch } from "#server/PostgresVersionMismatch.ts";
import { missingCommand, runCommand } from "#server/runCommand.ts";

export const LOCAL_SERVER = "postgresql://postgres:postgres@127.0.0.1:55432";

const READINESS_ATTEMPTS = 30;
const READINESS_DELAY = "1 second";

export const sql = Effect.fn("LocalPostgres.sql")(function* (value: string | URL, query: string) {
	const { url, options } = yield* Effect.fromResult(clientConnection(yield* Effect.fromResult(localDatabase(value))));
	const args = ["-X", "--set", "ON_ERROR_STOP=1", "-At", "-c", query];
	return yield* runCommand("psql", [...args, "--dbname", url.toString()], options).pipe(
		Effect.catchTag("PostgresCommandError", (error) => (missingCommand(error) ? sqlInContainer(url, args, options) : Effect.fail(error))),
	);
});

export const startPostgres = Effect.fn("LocalPostgres.startPostgres")(function* (connection: string | URL = LOCAL_SERVER) {
	const server = yield* Effect.fromResult(localDatabase(connection));
	server.pathname = "/postgres";
	const askVersion = sql(server, "SHOW server_version");
	const observedVersion = yield* askVersion.pipe(
		Effect.catchTag("PostgresCommandError", () =>
			Effect.andThen(startContainer(), askVersion.pipe(Effect.retry({ schedule: Schedule.spaced(READINESS_DELAY), times: READINESS_ATTEMPTS - 1 }))),
		),
	);
	if (!/^18\./u.test(observedVersion)) {
		return yield* new PostgresVersionMismatch({ expectedVersion: "18", observedVersion });
	}
});

export const emptyDatabase = Effect.fn("LocalPostgres.emptyDatabase")(function* (value: string) {
	const { name, url } = yield* Effect.fromResult(databaseToPrepare(value));
	url.pathname = "/postgres";
	if (yield* sql(url, `SELECT 1 FROM pg_stat_activity WHERE datname = '${name}' AND backend_type = 'client backend' LIMIT 1`)) {
		return yield* new LocalPostgresError({
			message: `The database ${name} is in use, so nothing was deleted. Stop pnpm dev and every other program that is connected to it, then run this again.`,
		});
	}
	yield* sql(url, `DROP DATABASE IF EXISTS "${name}"`);
	yield* sql(url, `CREATE DATABASE "${name}"`);
});

export const prepareDatabases = Effect.fn("LocalPostgres.prepareDatabases")(function* (values: readonly string[]) {
	const databases = yield* Effect.forEach(values, (value) => Effect.fromResult(databaseToPrepare(value)));
	yield* startPostgres(values[0]);
	for (const { name, url } of databases) {
		const server = new URL(url);
		server.pathname = "/postgres";
		if (!(yield* sql(server, `SELECT 1 FROM pg_database WHERE datname = '${name}'`))) {
			yield* sql(server, `CREATE DATABASE "${name}"`);
		}
	}
});
