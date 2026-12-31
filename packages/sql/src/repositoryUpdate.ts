import type { Cause } from "effect";
import { Effect, Schema, SchemaAST, SchemaIssue } from "effect";
import type { Model } from "effect/schema";
import type { SqlError } from "effect/sql/SqlError";
import { type GeneratedOnUpdate, generatedOnUpdate } from "#generatedOnUpdate.ts";
import { encodeGenerated } from "#generatedValues.ts";
import { valuesOf } from "#rowKey.ts";
import { unexpectedKey } from "#unexpectedKey.ts";
import type { WriteInput } from "#WriteInput.ts";

export type UpdateInput<TModel extends Model.Any> = WriteInput<TModel["update"]>;
export type WholeRow<TModel extends Model.Any> = Omit<UpdateInput<TModel>, GeneratedOnUpdate<TModel>>;

export type Column<TModel extends Model.Any, TId extends PropertyKey> = Exclude<Extract<keyof UpdateInput<TModel>, string>, TId>;
export type Selected<TModel extends Model.Any, TId extends PropertyKey, TColumn extends PropertyKey> = Required<
	Pick<UpdateInput<TModel>, Extract<TId | TColumn, keyof UpdateInput<TModel>>>
>;
export interface Columns<TColumn> {
	readonly columns: readonly [TColumn, ...TColumn[]];
}
type WriteResult<TModel extends Model.Any, A, E = never> = Effect.Effect<
	A,
	SqlError | Schema.SchemaError | E,
	TModel["update"]["EncodingServices"] | TModel["DecodingServices"]
>;

export interface Update<TModel extends Model.Any, TId extends PropertyKey> {
	<TColumn extends Column<TModel, TId>>(
		input: Selected<TModel, TId, TColumn>,
		options: Columns<TColumn> & { readonly onMissing: "fail" },
	): WriteResult<TModel, TModel["Type"], Cause.NoSuchElementError>;
	<TColumn extends Column<TModel, TId>>(input: Selected<TModel, TId, TColumn>, options: Columns<TColumn>): WriteResult<TModel, TModel["Type"]>;
	(input: WholeRow<TModel>, options: { readonly onMissing: "fail" }): WriteResult<TModel, TModel["Type"], Cause.NoSuchElementError>;
	(input: WholeRow<TModel>): WriteResult<TModel, TModel["Type"]>;
}

export interface UpdateVoid<TModel extends Model.Any, TId extends PropertyKey> {
	<TColumn extends Column<TModel, TId>>(
		input: Selected<TModel, TId, TColumn>,
		options: Columns<TColumn>,
	): Effect.Effect<void, SqlError | Schema.SchemaError, TModel["update"]["EncodingServices"]>;
	(input: WholeRow<TModel>): Effect.Effect<void, SqlError | Schema.SchemaError, TModel["update"]["EncodingServices"]>;
}

const selectedUpdate = Effect.fnUntraced(function* (
	model: Model.Any,
	columns: readonly string[],
	rowColumns: readonly string[],
	input: Readonly<Record<string, unknown>>,
) {
	const ast = model.update.ast;
	const fields = SchemaAST.isObjects(ast) ? ast.propertySignatures : [];
	const writable = new Set(fields.map((field) => String(field.name)));
	const invalid = columns.find((column) => rowColumns.includes(column) || !writable.has(column));
	if (columns.length === 0 || invalid !== undefined) {
		return yield* Effect.fail(unexpectedKey(ast, invalid ?? ""));
	}
	const given = new Set([...rowColumns, ...columns]);
	const missing = [...given].find((column) => !Object.hasOwn(input, column));
	if (missing !== undefined) {
		return yield* Effect.fail(new Schema.SchemaError(new SchemaIssue.Pointer([missing], new SchemaIssue.MissingKey(undefined))));
	}
	const generated = generatedOnUpdate(model);
	const written = fields.filter((field) => given.has(String(field.name)) || generated.includes(field));
	const Request = Schema.make<Schema.Constraint>(new SchemaAST.Objects(written, []));
	return yield* encodeGenerated(Request)(Object.fromEntries(Object.entries(input).filter(([column]) => given.has(column))));
});

// The columns an update stores: the whole row, or those that name the row and the chosen ones.
export function encodeUpdated(model: Model.Any, rowColumns: readonly string[]) {
	const encodeWholeRow = encodeGenerated(model.update);
	const generated = new Set(generatedOnUpdate(model).map((field) => String(field.name)));
	return (input: unknown, columns?: readonly string[]) =>
		Effect.gen(function* () {
			const row = yield* valuesOf(input);
			return yield* valuesOf(
				yield* columns === undefined
					? encodeWholeRow(Object.fromEntries(Object.entries(row).filter(([column]) => !generated.has(column))))
					: selectedUpdate(model, columns, rowColumns, row),
			);
		});
}
