import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { PgBoss } from "pg-boss";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import type { ClientDatabase } from "#server/ClientDatabase.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { runningIn } from "#test/postgres/engine.ts";
import { clientErrorLines } from "#test/postgres/readouts.ts";

const Backend = Schema.Tuple([Schema.Struct({ pid: Schema.Number })]);

function databaseOf(engine: DatabaseEngine, name: string): ClientDatabase {
	const db = runningIn(engine, name).client.getDb?.();
	if (db === undefined) {
		throw new Error(`${name}'s client exposes no database`);
	}
	return db;
}

async function pidOf(db: ClientDatabase) {
	const { rows } = await db.executeSql("select pg_backend_pid() as pid");
	return Schema.decodeUnknownSync(Backend)(rows)[0].pid;
}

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
		connectionDrops: (name: string) => {
			tell(`PostgreSQL terminates a connection ${name} holds`);
			return Effect.flatMap(
				Effect.promise(() => pidOf(databaseOf(engine, name))),
				(pid) => engine.sql`select pg_terminate_backend(${pid})`,
			);
		},
		lockTable: (table: "job" | "version") => {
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
		untilBlocked: (name: string) => {
			tell(`wait until ${name} has a connection that waits for a lock`);
			return observeUntil(
				engine.sql`select pid from pg_stat_activity where datname = current_database() and application_name = ${name} and wait_event_type = 'Lock'`,
				(rows) => rows.length > 0,
				`a connection of ${name} to wait for a lock`,
			);
		},
		untilClientErrors: (count: number) => {
			tell(`wait until ${count} client errors are logged`);
			return observeUntil(
				Effect.sync(() => clientErrorLines(engine)),
				(lines) => lines.length >= count,
				`${count} logged client errors`,
			);
		},
		untilDisconnected: (name: string) => {
			tell(`wait until PostgreSQL holds no connection of ${name}`);
			return observeUntil(
				engine.sql`select pid from pg_stat_activity where datname = current_database() and application_name = ${name}`,
				(rows) => rows.length === 0,
				`every connection of ${name} to close`,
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
