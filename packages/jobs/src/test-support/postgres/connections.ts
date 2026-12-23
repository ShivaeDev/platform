import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import { PgBoss } from "pg-boss";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { runningIn } from "#test/postgres/engine.ts";
import { clientErrorLines } from "#test/postgres/readouts.ts";

export function connectionVerbs(engine: DatabaseEngine, tell: (line: string) => void) {
	let unlock: Effect.Effect<unknown, unknown> = Effect.void;

	return {
		clientReports: (name: string, message: string) => {
			tell(`the pg-boss client of ${name} reports ${message}`);
			return Effect.sync(() => {
				const client = runningIn(engine, name).client;
				if (client instanceof PgBoss) {
					client.emit("error", new Error(message));
				}
			});
		},
		lockTable: (table: "job") => {
			tell(`a second connection locks the ${table} table`);
			return Effect.gen(function* () {
				const context = yield* Layer.build(postgresLayer(engine.url, { maxConnections: 1 }));
				const connection = yield* Context.get(context, SqlClient.SqlClient).reserve;
				yield* connection.executeRaw("BEGIN", []);
				yield* connection.executeRaw(`LOCK TABLE pgboss.${table} IN ACCESS EXCLUSIVE MODE`, []);
				unlock = connection.executeRaw("ROLLBACK", []);
				yield* Effect.addFinalizer(() => Effect.ignore(unlock));
			});
		},
		unlockTable: () => {
			tell("the second connection lets the table go");
			return Effect.suspend(() => unlock);
		},
		untilClientErrors: (count: number) => {
			tell(`wait until ${count} client errors are logged`);
			return observeUntil(
				Effect.sync(() => clientErrorLines(engine)),
				(lines) => lines.length >= count,
				`${count} logged client errors`,
			);
		},
	};
}

export const serverTlsAbsent = Effect.fnUntraced(function* (engine: DatabaseEngine) {
	const [setting] = yield* engine.sql<{ readonly ssl: string }>`show ssl`;
	if (setting?.ssl === "on") {
		return yield* Effect.die(new Error("These stories expect the shared test PostgreSQL to serve no TLS"));
	}
});
