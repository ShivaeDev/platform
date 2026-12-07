import { Redacted, type SchemaAST } from "effect";
import { memberAt, redactedLabel } from "#redactedSchema.ts";

export type InputValue<T> = [Exclude<T, undefined>] extends [Redacted.Redacted<infer TValue>] ? TValue | Extract<T, undefined> : T;

interface InputBinding<T> {
	readonly fromInput: (value: InputValue<T>) => T;
	readonly toInput: (value: T) => InputValue<T>;
}

// An input edits the plain secret while form state and submissions keep the field Redacted, so only the input binding unwraps it.
export function inputBinding<T>(schema: { readonly ast: SchemaAST.AST }, path: readonly PropertyKey[]): InputBinding<T>;
export function inputBinding(schema: { readonly ast: SchemaAST.AST }, path: readonly PropertyKey[]): InputBinding<unknown> {
	const options = redactedLabel(memberAt(schema.ast, path));
	if (options === undefined) {
		return { fromInput: (value) => value, toInput: (value) => value };
	}
	return {
		fromInput: (value) => (value === undefined ? value : Redacted.make(value, options)),
		toInput: (value) => (Redacted.isRedacted(value) ? Redacted.value(value) : value),
	};
}
