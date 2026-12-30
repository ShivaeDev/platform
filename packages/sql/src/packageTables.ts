import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { advisoryXactLock } from "#advisoryXactLock.ts";
import { tableExists } from "#tableExists.ts";

export interface PackageTables<E, R> {
	readonly create: Effect.Effect<unknown, E, R>;
	readonly lastTable: string;
	// A column that came later than its table, so a database can have the one without the other.
	readonly laterColumn?: string;
	readonly name: string;
}

export function packageTables<E, R>({ create, lastTable, laterColumn, name }: PackageTables<E, R>) {
	return {
		apply: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			// Without the lock, "if not exists" fails for one of two processes that migrate at the same moment.
			yield* sql.withTransaction(Effect.andThen(advisoryXactLock(`tables:${lastTable}`), create));
		}),
		name,
		pending: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			const table = sql`${sql(lastTable)}`;
			if (!(yield* tableExists(table))) {
				return `the table ${lastTable} is missing`;
			}
			if (laterColumn === undefined) {
				return undefined;
			}
			const columns = yield* sql`select where exists (
				select from pg_attribute where attrelid = to_regclass(${table.compile()[0]}) and attname = ${laterColumn}
			)`;
			return columns.length === 0 ? `the column ${laterColumn} of ${lastTable} is missing` : undefined;
		}),
	};
}
