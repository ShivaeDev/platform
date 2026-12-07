import { Schema, type SchemaAST } from "effect";

const RedactedRepresentation = Schema.Struct({
	id: Schema.Literal("effect/schema/Redacted"),
	payload: Schema.NullOr(Schema.Struct({ label: Schema.optionalKey(Schema.String) })),
});
const isRedactedRepresentation = Schema.is(RedactedRepresentation);

export function redactedLabel(ast: SchemaAST.AST | undefined): { readonly label?: string } | undefined {
	const representation = ast?._tag === "Declaration" ? ast.annotations?.representation : undefined;
	if (!isRedactedRepresentation(representation)) {
		return undefined;
	}
	return representation.payload?.label === undefined ? {} : { label: representation.payload.label };
}

// An optional or nullable member is a Union with Undefined or Null, and the value it holds when present is that other member.
function present(ast: SchemaAST.AST | undefined): SchemaAST.AST | undefined {
	if (ast?._tag !== "Union") {
		return ast;
	}
	const members = ast.types.filter((member) => member._tag !== "Undefined" && member._tag !== "Null");
	return members.length === 1 ? present(members[0]) : ast;
}

export function memberAt(schema: SchemaAST.AST | undefined, path: readonly PropertyKey[]): SchemaAST.AST | undefined {
	const ast = present(schema);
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

export function isRedacted(ast: SchemaAST.AST | undefined) {
	return redactedLabel(ast) !== undefined;
}
