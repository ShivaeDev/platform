import { Effect, Schema, SchemaAST } from "effect";
import type { Model } from "effect/schema";
import { encodeGenerated, generatedValues } from "#generatedValues.ts";

interface Defaulted {
	readonly "~type.constructor.default": "with-default";
}

// The fields that every update fills in anew, such as Model.DateTimeUpdateFromDate.
export type GeneratedOnUpdate<TModel extends Model.Any> = TModel["update"] extends { readonly fields: infer TFields }
	? {
			[TKey in keyof TFields]: TFields[TKey] extends Defaulted ? (TModel["fields"][TKey & string] extends Defaulted ? never : TKey) : never;
		}[keyof TFields]
	: never;

const record = Schema.decodeUnknownEffect(Schema.Record(Schema.String, Schema.Unknown));

function constructorDefault(schema: { readonly ast: SchemaAST.AST } | undefined) {
	return schema?.ast.context?.constructorDefault;
}

// An ordinary default, such as a status that starts as "open", is the same on every variant and would undo what the row holds;
// a default that only the update variant has, such as the time of Model.DateTimeUpdateFromDate, is meant for every update.
export function generatedOnUpdate(model: Model.Any) {
	const fields = SchemaAST.isObjects(model.update.ast) ? model.update.ast.propertySignatures : [];
	return fields.filter((field) => {
		const generated = constructorDefault({ ast: field.type });
		return generated !== undefined && generated !== constructorDefault(model.fields[String(field.name)]);
	});
}

export function wholeRowValues(model: Model.Any) {
	const fill = generatedValues(model.update);
	const generated = new Set(generatedOnUpdate(model).map((field) => String(field.name)));
	return (input: unknown) =>
		Effect.flatMap(record(input), (row) => fill(Object.fromEntries(Object.entries(row).filter(([column]) => !generated.has(column)))));
}

export function freshValues(model: Model.Any) {
	const encode = encodeGenerated(Schema.make<Schema.Constraint>(new SchemaAST.Objects(generatedOnUpdate(model), [])));
	return Effect.flatMap(
		Effect.suspend(() => encode({})),
		record,
	);
}
