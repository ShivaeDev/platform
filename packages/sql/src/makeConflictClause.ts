import { Effect, Schema, SchemaAST, SchemaIssue } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { makeFilter } from "#repositoryFilter.ts";
import type { UpsertAssignment } from "#upsertColumns.ts";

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
	function assignment(entry: UpsertAssignment) {
		const column = typeof entry === "string" ? entry : entry.column;
		const incoming = sql`excluded.${sql(column)}`;
		const stored = sql`${sql(options.tableName)}.${sql(column)}`;
		let value = incoming;
		if (typeof entry !== "string") {
			value = entry.mode === "add" ? sql`${stored} + ${incoming}` : sql`coalesce(${incoming}, ${stored})`;
		}
		return sql`${sql(column)} = ${value}`;
	}
	function clause(
		encoded: Readonly<Record<string, unknown>>,
		updateColumns?: readonly UpsertAssignment[],
		updateWhere?: Readonly<Record<string, unknown>>,
	) {
		return Effect.gen(function* () {
			yield* validateColumns(encoded, conflictColumns);
			if (updateColumns !== undefined) {
				yield* validateColumns(
					encoded,
					updateColumns.map((entry) => (typeof entry === "string" ? entry : entry.column)),
					[...idColumns, ...conflictColumns, ...immutable],
				);
			}
			const conflict = sql.csv(conflictColumns.map((column) => sql`${sql(column)}`));
			const action = updateColumns === undefined ? sql`do nothing` : sql`do update set ${sql.csv(updateColumns.map(assignment))}`;
			const condition = updateWhere === undefined ? sql`` : sql`where ${yield* updateFilter.where(updateWhere, true, true)}`;
			return sql`on conflict (${conflict}) ${action} ${condition}`;
		});
	}
	return clause;
});
