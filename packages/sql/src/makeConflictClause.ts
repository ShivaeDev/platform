import { Effect, SchemaAST } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import type { Fragment } from "effect/sql/Statement";
import { freshValues } from "#generatedOnUpdate.ts";
import { keeperColumns } from "#markedColumns.ts";
import { makeFilter } from "#repositoryFilter.ts";
import { unexpectedKey } from "#unexpectedKey.ts";

export const makeConflictClause = Effect.fnUntraced(function* (
	model: Model.Any,
	options: {
		readonly tableName: string;
		readonly conflictColumns: readonly string[];
		readonly idColumns: readonly string[];
	},
) {
	const sql = yield* SqlClient.SqlClient;
	const { conflictColumns, idColumns, tableName } = options;
	const keepers = keeperColumns(model.fields);
	const updateFilter = yield* makeFilter(model, options);
	const updateFields = SchemaAST.isObjects(model.update.ast) ? model.update.ast.propertySignatures.map((field) => field.name) : [];
	const immutable = Object.keys(model.fields).filter((column) => !updateFields.includes(column));
	function invalid(column: string) {
		return Effect.fail(unexpectedKey(model.ast, column));
	}
	function validateColumns(encoded: Readonly<Record<string, unknown>>, columns: readonly string[], excluded: readonly string[] = []) {
		return Effect.gen(function* () {
			if (columns.length === 0) {
				return yield* invalid("");
			}
			for (const column of columns) {
				if (!(Object.hasOwn(model.fields, column) && Object.hasOwn(encoded, column)) || excluded.includes(column)) {
					return yield* invalid(column);
				}
			}
		});
	}
	const fresh = freshValues(model);
	const doUpdate = Effect.fnUntraced(function* (columns: readonly string[]) {
		const generated = Object.entries(yield* fresh).filter(([column]) => !columns.includes(column));
		return sql`do update set ${sql.csv([
			...columns.map((column) => sql`${sql(column)} = excluded.${sql(column)}`),
			...generated.map(([column, value]) => sql`${sql(column)} = ${value}`),
		])}`;
	});
	function clause(encoded: Readonly<Record<string, unknown>>, updateColumns?: readonly string[], updateWhere?: Readonly<Record<string, unknown>>) {
		return Effect.gen(function* () {
			yield* validateColumns(encoded, conflictColumns);
			if (updateColumns !== undefined) {
				yield* validateColumns(encoded, updateColumns, [...idColumns, ...conflictColumns, ...immutable]);
			}
			const conflict = sql.csv(conflictColumns.map((column) => sql`${sql(column)}`));
			const action = updateColumns === undefined ? sql`do nothing` : yield* doUpdate(updateColumns);
			// Where a conflict does not name whose the row is, it may hit a stranger's, and that stays as it is. An update that names the owner or the group hands the row over on purpose.
			const others = updateColumns === undefined ? [] : keepers.filter((column) => ![...conflictColumns, ...updateColumns].includes(column));
			const conditions: Fragment[] = others.map((column) => sql`${sql(tableName)}.${sql(column)} is not distinct from excluded.${sql(column)}`);
			if (updateWhere !== undefined) {
				conditions.push(yield* updateFilter.where(updateWhere));
			}
			const condition = conditions.length === 0 ? sql`` : sql`where ${sql.and(conditions)}`;
			return sql`on conflict (${conflict}) ${action} ${condition}`;
		});
	}
	return clause;
});
