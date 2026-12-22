import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { PgBoss } from "pg-boss";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import type { ClientDatabase } from "#server/ClientDatabase.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { admin, runningIn } from "#test/postgres/engine.ts";
import { clientErrorLines } from "#test/postgres/readouts.ts";
import { idOf } from "#test/postgres/verbs.ts";
import { untilWork } from "#test/workers.ts";

const Result = Schema.Struct({ rows: Schema.mutable(Schema.Array(Schema.Any)) });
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
	const openTransaction = Effect.gen(function* () {
		const context = yield* Layer.build(postgresLayer(engine.url, { maxConnections: 1 }));
		const connection = yield* Context.get(context, SqlClient.SqlClient).reserve;
		yield* connection.executeRaw("BEGIN", []);
		unlock = connection.executeRaw("ROLLBACK", []);
		yield* Effect.addFinalizer(() => Effect.ignore(unlock));
		return connection;
	});

	return {
		cancelsInOpenTransaction: (as: string) => {
			tell(`a second connection cancels ${as} in a transaction that stays open`);
			return Effect.gen(function* () {
				const client = yield* admin(engine);
				const connection = yield* openTransaction;
				const { id, queue } = idOf(engine, as);
				const db = {
					executeSql: (text: string, values: readonly unknown[] = []) =>
						Effect.runPromise(Effect.map(connection.executeRaw(text, values), Schema.decodeUnknownSync(Result))),
				};
				yield* Effect.promise(() => client.cancel(queue.name, id, { db }));
			});
		},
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
			return Effect.flatMap(openTransaction, (connection) => connection.executeRaw(`LOCK TABLE pgboss.${table} IN ACCESS EXCLUSIVE MODE`, []));
		},
		takesCancelBackAfterLooks: (looks: number) => {
			tell(`the second connection takes the cancel back once the workers have looked for work ${looks} more times`);
			const seen = engine.clock.delays.length;
			return untilWork(engine.work, () => (engine.clock.delays.length >= seen + looks ? true : undefined)).pipe(
				Effect.andThen(Effect.suspend(() => unlock)),
				Effect.forkScoped,
			);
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
