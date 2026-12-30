import { Effect, Schema, Struct } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { wholeRowValues } from "#generatedOnUpdate.ts";
import { encodeGenerated } from "#generatedValues.ts";
import { makeConflictClause } from "#makeConflictClause.ts";
import type { OptimisticConcurrencyError } from "#repository.ts";
import { selectedUpdate } from "#repositoryUpdate.ts";
import { keyOf, keyValues, rowWithKey, valuesOf } from "#rowKey.ts";

const Version = Schema.Number.check(Schema.isInt(), Schema.isGreaterThanOrEqualTo(0));
export interface VersionedOptions {
	readonly conflict: (id: unknown, expectedVersion: number, reason: "missing" | "stale") => OptimisticConcurrencyError;
	readonly conflictColumns?: readonly string[];
	readonly idColumns: readonly string[];
	readonly tableName: string;
	readonly versionColumn: string;
}

export const versionedStatements = Effect.fnUntraced(function* (model: Model.Any, options: VersionedOptions) {
	const sql = yield* SqlClient.SqlClient;
	const withKey = yield* rowWithKey;
	const { tableName, idColumns, versionColumn, conflict } = options;
	const encodeKey = Schema.encodeEffect(Schema.Struct(Struct.pick(model.fields, idColumns)));
	const versionSchema = model.fields[versionColumn];
	if (versionSchema === undefined) {
		return yield* Effect.die(new Error(`Unknown version column: ${versionColumn}`));
	}
	const encodeVersion = Schema.encodeEffect(versionSchema);
	const encodeInsert = encodeGenerated(model.insert);
	const wholeRow = wholeRowValues(model);
	const encodeWholeRow = Schema.encodeEffect<Schema.Constraint>(model.update);
	const validateVersion = Schema.decodeUnknownEffect(Version);
	const clause =
		options.conflictColumns === undefined ? undefined : yield* makeConflictClause(model, { ...options, conflictColumns: options.conflictColumns });
	function classify(id: unknown, encoded: Readonly<Record<string, unknown>>, expected: number) {
		return Effect.gen(function* () {
			const rows = yield* sql`select 1 from ${sql(tableName)} where ${withKey(idColumns, encoded)}`;
			return yield* Effect.fail(conflict(id, expected, rows.length === 0 ? "missing" : "stale"));
		});
	}
	function insert(input: unknown, ignore = false) {
		return Effect.gen(function* () {
			const encoded = { ...(yield* valuesOf(yield* encodeInsert(input))), [versionColumn]: 0 };
			const suffix = ignore && clause !== undefined ? yield* clause(encoded) : sql``;
			return sql`insert into ${sql(tableName)} ${sql.insert(encoded)} ${suffix}`;
		});
	}
	function update(input: Readonly<Record<string, unknown>>, columns?: readonly string[]) {
		return Effect.gen(function* () {
			const encoded = yield* valuesOf(
				yield* columns === undefined
					? Effect.flatMap(wholeRow(input), encodeWholeRow)
					: Effect.flatMap(selectedUpdate(model, columns, [...idColumns, versionColumn], input), ({ Request, values }) =>
							Schema.encodeEffect(Request)(values),
						),
			);
			const expectedVersion = yield* validateVersion(encoded[versionColumn]);
			const assignments = Object.entries(encoded).filter(([column]) => !idColumns.includes(column) && column !== versionColumn);
			const set = sql.csv([
				...assignments.map(([column, value]) => sql`${sql(column)} = ${value}`),
				sql`${sql(versionColumn)} = ${sql(versionColumn)} + 1`,
			]);
			return {
				classify: () => classify(keyOf(idColumns, input), encoded, expectedVersion),
				statement: sql`update ${sql(tableName)} set ${set} where ${withKey(idColumns, encoded)} and ${sql(versionColumn)} = ${expectedVersion}`,
			};
		});
	}
	function remove(id: unknown, expected: number) {
		return Effect.gen(function* () {
			const expectedVersion = yield* validateVersion(yield* encodeVersion(expected));
			const yieldedKey = yield* valuesOf(keyValues(idColumns, id));
			const encoded = yield* valuesOf(yield* encodeKey(yieldedKey));
			return {
				classify: () => classify(keyOf(idColumns, yieldedKey), encoded, expectedVersion),
				statement: sql`delete from ${sql(tableName)} where ${withKey(idColumns, encoded)} and ${sql(versionColumn)} = ${expectedVersion}`,
			};
		});
	}
	return { insert, remove, update };
});
