import { Effect, Schema, SchemaAST, SchemaIssue } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { freshValues } from "#generatedOnUpdate.ts";
import { makeFilter } from "#repositoryFilter.ts";

export const makeConflictClause = Effect.fnUntraced(function* (
	model: Model.Any,
	options: {
		readonly tableName: string;
		readonly conflictColumns: readonly string[];
		readonly idColumns: readonly string[];
	},
) {
	const sql = yield* SqlClient.SqlClient;
	const { conflictColumns, idColumns } = options;
	const updateFilter = yield* makeFilter(model, options);
	const updateFields = SchemaAST.isObjects(model.update.ast) ? model.update.ast.propertySignatures.map((field) => field.name) : [];
	const immutable = Object.keys(model.fields).filter((column) => !updateFields.includes(column));
	function invalid(column: string) {
		return Effect.fail(new Schema.SchemaError(new SchemaIssue.Pointer([column], new SchemaIssue.UnexpectedKey(model.ast, column))));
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
			const condition = updateWhere === undefined ? sql`` : sql`where ${yield* updateFilter.where(updateWhere, true, true)}`;
			return sql`on conflict (${conflict}) ${action} ${condition}`;
		});
	}
	return clause;
});
