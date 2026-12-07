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

function redactedLabel(ast: SchemaAST.AST | undefined): { readonly label?: string } | undefined {
	const representation = ast?._tag === "Declaration" ? ast.annotations?.representation : undefined;
	if (!isRedactedRepresentation(representation)) {
		return undefined;
	}
	return representation.payload?.label === undefined ? {} : { label: representation.payload.label };
}

function memberAt(ast: SchemaAST.AST | undefined, path: readonly PropertyKey[]): SchemaAST.AST | undefined {
	const [head, ...rest] = path;
	if (head === undefined || ast === undefined) {
		return ast;
	}
	if (ast._tag === "Objects") {
		return memberAt(ast.propertySignatures.find(({ name }) => name === head)?.type, rest);
	}
	if (ast._tag === "Arrays" && typeof head === "number") {
		return memberAt(ast.elements[head] ?? ast.rest[0], rest);
	}
	return undefined;
}

// A stored draft would hold a Redacted field only as its "<redacted>" placeholder, so drafts leave those fields out and restore them to their initial values.
export function redactedValues(schema: { readonly ast: SchemaAST.AST }, values: unknown): Readonly<Record<string, unknown>> {
	if (typeof values !== "object" || values === null) {
		return {};
	}
	return Object.fromEntries(Object.entries(values).filter(([name]) => redactedLabel(memberAt(schema.ast, [name])) !== undefined));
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
