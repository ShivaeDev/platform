import { Array, type Cause, DateTime, Effect, Schema, Struct } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import type { Fragment } from "effect/sql/Statement";
import { restrictingFilter } from "#deleteFilter.ts";
import { encodeInserted } from "#encodeInserted.ts";
import type { OptimisticConcurrencyError } from "#repository.ts";
import type { RepositoryChanges } from "#repositoryChanges.ts";
import { makeFilter } from "#repositoryFilter.ts";
import { encodeUpdated } from "#repositoryUpdate.ts";
import { keyOf, keyValues, rowWithKey, valuesOf } from "#rowKey.ts";

const Version = Schema.Number.check(Schema.isInt(), Schema.isGreaterThanOrEqualTo(0));
const decodeVersion = Schema.decodeUnknownEffect(Version);
const filterRecord = Schema.decodeUnknownEffect(Schema.Record(Schema.PropertyKey, Schema.Unknown));

type Values = Readonly<Record<string, unknown>>;

interface WriteOptions {
	readonly changes: RepositoryChanges;
	readonly conflict: (id: unknown, expectedVersion: number, reason: "missing" | "stale") => OptimisticConcurrencyError;
	readonly idColumns: readonly string[];
	readonly keepsDeleted: boolean;
	readonly tableName: string;
	readonly versionColumn: string | undefined;
}

export const repositoryWrites = Effect.fnUntraced(function* (model: Model.Any, options: WriteOptions) {
	const sql = yield* SqlClient.SqlClient;
	const withKey = yield* rowWithKey;
	const { changes, conflict, idColumns, keepsDeleted, tableName, versionColumn } = options;
	const table = sql(tableName);
	const { where } = yield* makeFilter(model);
	// An edit names its row by the key and, in a table with a version, by the version that was read.
	const rowColumns = versionColumn === undefined ? idColumns : [...idColumns, versionColumn];
	const RowKey = Schema.Struct(Struct.pick(model.fields, rowColumns));
	const encodeRowKey = Schema.encodeUnknownEffect(RowKey);
	const isRowKey = Schema.is(RowKey);
	const encodeInsert = encodeInserted(model, versionColumn);
	const encodeUpdate = encodeUpdated(model, rowColumns);
	const decodeRow = Schema.decodeUnknownEffect(model);

	const written = Effect.fnUntraced(function* (statement: Fragment) {
		const rows = yield* sql`${statement} returning ${changes.returning()}`;
		yield* changes.record(rows);
		return rows;
	});
	const writtenRow = Effect.fnUntraced(function* (input: Values, row: Values, statement: (at: Fragment) => Fragment) {
		if (versionColumn === undefined) {
			return yield* written(statement(withKey(idColumns, row)));
		}
		const expectedVersion = yield* decodeVersion(row[versionColumn]);
		const rows = yield* written(statement(withKey(rowColumns, row)));
		if (rows.length === 0) {
			const present = yield* sql`select 1 from ${table} where ${withKey(idColumns, row)}`;
			return yield* conflict(keyOf(idColumns, input), expectedVersion, present.length === 0 ? "missing" : "stale");
		}
		return rows;
	});
	const inserted = Effect.fnUntraced(function* (input: unknown) {
		const row = yield* encodeInsert(input);
		return yield* written(sql`insert into ${table} ${Object.keys(row).length === 0 ? sql`default values` : sql.insert(row)}`);
	});
	const updated = Effect.fnUntraced(function* (input: Values, columns?: readonly string[]) {
		const row = yield* encodeUpdate(input, columns);
		const values = Object.entries(row)
			.filter(([column]) => !rowColumns.includes(column))
			.map(([column, value]) => sql`${sql(column)} = ${value}`);
		if (versionColumn !== undefined) {
			values.push(sql`${sql(versionColumn)} = ${sql(versionColumn)} + 1`);
		}
		return yield* writtenRow(input, row, (at) => sql`update ${table} set ${sql.csv(values)} where ${at}`);
	});
	const deleted = Effect.fnUntraced(function* (input: unknown, expectedVersion?: number) {
		const now = DateTime.formatIso(yield* DateTime.now);
		function statement(at: Fragment) {
			return keepsDeleted ? sql`update ${table} set deleted_at = ${now} where ${at}` : sql`delete from ${table} where ${at}`;
		}
		const key = { ...(yield* valuesOf(keyValues(idColumns, input))), ...(versionColumn === undefined ? {} : { [versionColumn]: expectedVersion }) };
		// An unversioned key of several columns is already the filter that names its row.
		if (versionColumn !== undefined || (idColumns.length === 1 && isRowKey(key))) {
			return yield* writtenRow(key, yield* Effect.flatMap(encodeRowKey(key), valuesOf), statement);
		}
		return yield* written(statement(yield* where(yield* restrictingFilter(yield* filterRecord(input)))));
	});
	function operation(name: string) {
		return <A, E, R>(effect: Effect.Effect<A, E, R>) => changes.write(effect).pipe(Effect.withSpan(`${tableName}.${name}`));
	}
	function returned(rows: readonly unknown[]) {
		return Effect.flatMap(Effect.fromOption(Array.head(rows)), decodeRow);
	}
	function orDefect<A, E, R>(row: Effect.Effect<A, E | Cause.NoSuchElementError, R>) {
		return Effect.catchTag(row, "NoSuchElementError", Effect.die);
	}
	return {
		delete: (...args: Parameters<typeof deleted>) => deleted(...args).pipe(Effect.asVoid, operation("delete")),
		insert: (input: unknown) => inserted(input).pipe(Effect.flatMap(returned), orDefect, operation("insert")),
		insertVoid: (input: unknown) => inserted(input).pipe(Effect.asVoid, operation("insertVoid")),
		update: (input: Values, settings?: { readonly onMissing?: "fail"; readonly columns?: readonly string[] }) => {
			const row = Effect.flatMap(updated(input, settings?.columns), returned);
			return operation("update")(settings?.onMissing === "fail" ? row : orDefect(row));
		},
		updateVoid: (input: Values, settings?: { readonly columns: readonly string[] }) =>
			updated(input, settings?.columns).pipe(Effect.asVoid, operation("updateVoid")),
	};
});
