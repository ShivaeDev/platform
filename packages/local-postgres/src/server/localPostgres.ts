import { Effect, Schedule } from "effect";
import { assertLocalDatabase } from "#server/assertLocalDatabase.ts";
import { databaseToPrepare } from "#server/databaseToPrepare.ts";
import { docker } from "#server/docker.ts";
import type { DockerEnvironment } from "#server/dockerEnvironment.ts";
import { ensureConnections } from "#server/ensureConnections.ts";
import { LocalPostgresError } from "#server/LocalPostgresError.ts";
import { startContainer } from "#server/localContainer.ts";
import { localSql } from "#server/localSql.ts";
import { PostgresVersionMismatch } from "#server/PostgresVersionMismatch.ts";
import type { CommandOptions } from "#server/runCommand.ts";

export const LOCAL_SERVER = "postgresql://postgres:postgres@127.0.0.1:55432";

const READINESS_ATTEMPTS = 30;
const READINESS_DELAY = "1 second";

export function localPostgres(environment: DockerEnvironment) {
	function localDocker(args: readonly string[], options?: CommandOptions) {
		return docker(environment, args, options);
	}
	const sql = localSql(localDocker);
	const startPostgres = Effect.fn("LocalPostgres.startPostgres")(function* (connection = LOCAL_SERVER) {
		const server = yield* Effect.try({
			catch: () => new LocalPostgresError({ message: "Invalid local database URL." }),
			try: () => new URL(connection),
		});
		server.pathname = "/postgres";
		yield* Effect.fromResult(assertLocalDatabase(server.toString(), ["postgres"]));
		function waitForVersion() {
			return sql(server, "SHOW server_version").pipe(Effect.retry({ schedule: Schedule.spaced(READINESS_DELAY), times: READINESS_ATTEMPTS - 1 }));
		}
		function confirmVersion(observed: string) {
			return /^18\.6(?:\s|$)/u.test(observed)
				? Effect.void
				: Effect.fail(new PostgresVersionMismatch({ expectedVersion: "18.6", observedVersion: observed }));
		}
		const version = yield* sql(server, "SHOW server_version").pipe(
			Effect.catchTag("PostgresCommandError", () => Effect.andThen(startContainer(localDocker), waitForVersion)),
		);
		yield* confirmVersion(version);
		yield* ensureConnections(
			localDocker,
			(query) => sql(server, query),
			() => Effect.flatMap(waitForVersion(), confirmVersion),
		);
	});
	const prepareDatabases = Effect.fn("LocalPostgres.prepareDatabases")(function* (values: readonly string[]) {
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
	return { prepareDatabases, sql, startPostgres };
}
