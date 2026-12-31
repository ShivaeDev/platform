import type { Cause } from "effect";
import { Effect, Schema, SchemaAST, SchemaIssue } from "effect";
import type { Model } from "effect/schema";
import { type GeneratedOnUpdate, generatedOnUpdate } from "#generatedOnUpdate.ts";
import { encodeGenerated } from "#generatedValues.ts";
import { valuesOf } from "#rowKey.ts";
import { unexpectedKey } from "#unexpectedKey.ts";
import type { WriteInput } from "#WriteInput.ts";

export type UpdateInput<TModel extends Model.Any> = WriteInput<TModel["update"]>;
export type WholeRow<TModel extends Model.Any> = Omit<UpdateInput<TModel>, GeneratedOnUpdate<TModel>>;

type Column<TModel extends Model.Any, TRow extends PropertyKey> = Exclude<Extract<keyof UpdateInput<TModel>, string>, TRow>;
type Fixed<TModel extends Model.Any, TRow extends PropertyKey> = Readonly<
	Pick<TModel["Type"], Exclude<TRow, keyof UpdateInput<TModel>> & keyof TModel["Type"]>
>;
// Without columns the whole row is given, and with them the chosen ones and those that name the row, also one that the model keeps out of updates. A name that is no column asks for nothing here, so that the error is about that name.
type Given<TModel extends Model.Any, TRow extends PropertyKey, TColumn extends PropertyKey> = [TColumn] extends [never]
	? Fixed<TModel, TRow> & WholeRow<TModel>
	: [TColumn] extends [Column<TModel, TRow>]
		? Fixed<TModel, TRow> & Required<Pick<UpdateInput<TModel>, Extract<TRow | TColumn, keyof UpdateInput<TModel>>>>
		: unknown;
interface Options<TColumn> {
	readonly columns?: readonly [TColumn, ...TColumn[]];
}
type Chosen<TModel extends Model.Any, TRow extends PropertyKey, TColumn extends PropertyKey> = Options<
	[TColumn] extends [Column<TModel, TRow>] ? TColumn : Column<TModel, TRow>
>;

// An update of the row that the columns TRow name. It has one signature, because of several TypeScript explains only the last.
export type UpdateRow<TModel extends Model.Any, TRow extends PropertyKey, A, E, R> = <const TColumn extends PropertyKey = never>(
	input: Given<TModel, TRow, NoInfer<TColumn>>,
	options?: Chosen<TModel, TRow, TColumn>,
) => Effect.Effect<A, E, R>;

export type Update<TModel extends Model.Any, TRow extends PropertyKey, A, E, R> = <
	const TColumn extends PropertyKey = never,
	const TMissing extends "fail" = never,
>(
	input: Given<TModel, TRow, NoInfer<TColumn>>,
	options?: Chosen<TModel, TRow, TColumn> & { readonly onMissing?: TMissing },
) => Effect.Effect<A, E | ([TMissing] extends [never] ? never : Cause.NoSuchElementError), R>;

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
