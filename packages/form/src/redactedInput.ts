import { Redacted, Schema, type SchemaAST } from "effect";

export type InputValue<T> = [Exclude<T, undefined>] extends [Redacted.Redacted<infer TValue>] ? TValue | Extract<T, undefined> : T;

interface InputBinding<T> {
	readonly fromInput: (value: InputValue<T>) => T;
	readonly toInput: (value: T) => InputValue<T>;
}

const RedactedRepresentation = Schema.Struct({
	id: Schema.Literal("effect/schema/Redacted"),
	payload: Schema.NullOr(Schema.Struct({ label: Schema.optionalKey(Schema.String) })),
});
const isRedactedRepresentation = Schema.is(RedactedRepresentation);

function redactedLabel(member: { readonly ast: SchemaAST.AST } | undefined): { readonly label?: string } | undefined {
	const representation = member?.ast._tag === "Declaration" ? member.ast.annotations?.representation : undefined;
	if (!isRedactedRepresentation(representation)) {
		return undefined;
	}
	return representation.payload?.label === undefined ? {} : { label: representation.payload.label };
}

// An input edits the plain secret while form state and submissions keep the field Redacted, so only the input binding unwraps it.
export function inputBinding<T>(member: { readonly ast: SchemaAST.AST } | undefined): InputBinding<T>;
export function inputBinding(member: { readonly ast: SchemaAST.AST } | undefined): InputBinding<unknown> {
	const options = redactedLabel(member);
	if (options === undefined) {
		return { fromInput: (value) => value, toInput: (value) => value };
	}
	return {
		fromInput: (value) => (value === undefined ? value : Redacted.make(value, options)),
		toInput: (value) => (Redacted.isRedacted(value) ? Redacted.value(value) : value),
	};
}
