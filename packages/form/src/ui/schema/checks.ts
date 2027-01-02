import { Predicate, SchemaAST } from "effect";

function representation(annotations: Readonly<Record<string, unknown>> | undefined, part: "id" | "payload"): unknown {
	const found = annotations?.representation;
	return Predicate.isObject(found) ? found[part] : undefined;
}

function checksOf(ast: SchemaAST.AST): readonly SchemaAST.Check<unknown>[] {
	return [...(ast.checks ?? []), ...(ast.encoding ?? []).flatMap(({ to }) => checksOf(to))];
}

export function idOf(ast: SchemaAST.AST): unknown {
	return representation(ast.annotations, "id");
}

export function isWhole(ast: SchemaAST.AST): boolean {
	return checksOf(ast).some(({ annotations }) => representation(annotations, "id") === "effect/schema/isInt");
}

// `Days` of identity, which is one answer and no group of two dates.
export function isDays(ast: SchemaAST.AST): boolean {
	return checksOf(ast).some(({ annotations }) => representation(annotations, "id") === "@shivaedev/identity/isDays");
}

export function limitOf(ast: SchemaAST.AST, name: string): unknown {
	return checksOf(ast)
		.map(({ annotations }) => representation(annotations, "payload"))
		.map((payload) => (Predicate.isObject(payload) ? payload[name] : undefined))
		.find((found) => found !== undefined);
}

export function unitOf(ast: SchemaAST.AST): string | undefined {
	return checksOf(ast)
		.map(({ annotations }) => annotations?.unit)
		.find((unit) => typeof unit === "string");
}

export function membersOf(ast: SchemaAST.AST): readonly SchemaAST.AST[] {
	return SchemaAST.isUnion(ast) ? ast.types.flatMap(membersOf) : [ast];
}

export function literalsOf(ast: SchemaAST.AST): readonly unknown[] {
	if (SchemaAST.isLiteral(ast)) {
		return [ast.literal];
	}
	return SchemaAST.isEnum(ast) ? ast.enums.map(([, value]) => value) : [];
}

export function itemOf(ast: SchemaAST.AST): SchemaAST.AST | undefined {
	return SchemaAST.isArrays(ast) && ast.elements.every((first) => first === ast.rest[0]) ? ast.rest[0] : undefined;
}
