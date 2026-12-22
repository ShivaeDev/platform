import type { Cause } from "effect";
import { Effect, Schema, SchemaAST, SchemaIssue } from "effect";
import type { Model } from "effect/schema";
import type { SqlError } from "effect/sql/SqlError";
import { generatedValues } from "#generatedValues.ts";
import type { WriteInput } from "#WriteInput.ts";

export type UpdateInput<TModel extends Model.Any> = WriteInput<TModel["update"]>;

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
	(input: UpdateInput<TModel>, options: { readonly onMissing: "fail" }): WriteResult<TModel, TModel["Type"], Cause.NoSuchElementError>;
	(input: UpdateInput<TModel>): WriteResult<TModel, TModel["Type"]>;
}

export interface UpdateVoid<TModel extends Model.Any, TId extends PropertyKey> {
	<TColumn extends Column<TModel, TId>>(
		input: Selected<TModel, TId, TColumn>,
		options: Columns<TColumn>,
	): Effect.Effect<void, SqlError | Schema.SchemaError, TModel["update"]["EncodingServices"]>;
	(input: UpdateInput<TModel>): Effect.Effect<void, SqlError | Schema.SchemaError, TModel["update"]["EncodingServices"]>;
}

function constructorDefault(schema: { readonly ast: SchemaAST.AST } | undefined) {
	return schema?.ast.context?.constructorDefault;
}

// An ordinary default, such as a status that starts as "open", is the same on every variant and would undo what the row holds;
// a default that only the update variant has, such as the time of Model.DateTimeUpdateFromDate, is meant for every update.
function generatedByUpdate(model: Model.Any, field: SchemaAST.PropertySignature) {
	const generated = constructorDefault({ ast: field.type });
	return generated !== undefined && generated !== constructorDefault(model.fields[String(field.name)]);
}

export const selectedUpdate = Effect.fnUntraced(function* (
	model: Model.Any,
	columns: readonly string[],
	idColumns: readonly string[],
	input: Readonly<Record<string, unknown>>,
) {
	const ast = model.update.ast;
	const fields = SchemaAST.isObjects(ast) ? ast.propertySignatures : [];
	const writable = new Set(fields.map((field) => String(field.name)));
	const invalid = columns.find((column) => idColumns.includes(column) || !writable.has(column));
	if (columns.length === 0 || invalid !== undefined) {
		return yield* Effect.fail(new Schema.SchemaError(new SchemaIssue.Pointer([invalid ?? ""], new SchemaIssue.UnexpectedKey(ast, invalid ?? ""))));
	}
	const missing = [...idColumns, ...columns].find((column) => !Object.hasOwn(input, column));
	if (missing !== undefined) {
		return yield* Effect.fail(new Schema.SchemaError(new SchemaIssue.Pointer([missing], new SchemaIssue.MissingKey(undefined))));
	}
	const given = new Set([...idColumns, ...columns]);
	const written = fields.filter((field) => given.has(String(field.name)) || generatedByUpdate(model, field));
	const Request = Schema.make<Schema.Constraint>(new SchemaAST.Objects(written, []));
	const values = Object.fromEntries(Object.entries(input).filter(([column]) => given.has(column)));
	return { Request, values: yield* generatedValues(Request)(values) };
});
