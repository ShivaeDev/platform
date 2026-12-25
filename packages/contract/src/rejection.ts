import { Schema } from "effect";

export type TaggedRejection = Schema.Top & (new (...args: never) => { readonly _tag: string });

export type RejectionSpecs = Readonly<Record<string, TaggedRejection>>;

export type RejectedBy<TSpecs extends RejectionSpecs> = TSpecs[keyof TSpecs & string]["Type"];

export type RejectionUnion<TSpecs extends RejectionSpecs> = Schema.Union<readonly TSpecs[keyof TSpecs & string][]>;

export type MatchingTags<TSpecs extends RejectionSpecs> = {
	readonly [TTag in keyof TSpecs]: TSpecs[TTag]["Type"] extends { readonly _tag: TTag }
		? TSpecs[TTag]
		: `The rejection class under "${TTag & string}" must have that _tag`;
};

export type FieldRejection<TField extends string> = Readonly<{
	field: Schema.Literals<readonly TField[]>;
	message: Schema.String;
}>;

export function fieldRejection<const TFields extends Schema.Struct.Fields>(struct: {
	readonly fields: TFields;
}): FieldRejection<keyof TFields & string>;
export function fieldRejection<const TFields extends Schema.Struct.Fields, const TField extends keyof TFields & string>(
	struct: { readonly fields: TFields },
	fields: readonly TField[],
): FieldRejection<TField>;
export function fieldRejection(struct: { readonly fields: Schema.Struct.Fields }, fields?: readonly string[]): FieldRejection<string> {
	return { field: Schema.Literals(fields ?? Object.keys(struct.fields)), message: Schema.String };
}
