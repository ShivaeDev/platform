import { Predicate, SchemaAST } from "effect";

export const TAKEN = "This is in the list already";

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

export interface Unique {
	readonly by: (item: unknown) => unknown;
	readonly words: string;
}

// What a list says must differ between its items, in each of its checks: the whole of each with Effect's `isUnique`, or a part with `isUniqueBy` of
// contract.
export function uniqueOf(ast: SchemaAST.AST): readonly Unique[] {
	return checksOf(ast).flatMap(({ annotations }): Unique[] => {
		const by = annotations?.arbitraryConstraint?.uniqueBy;
		const message = annotations?.message;
		return by === undefined ? [] : [{ by, words: typeof message === "string" ? message : TAKEN }];
	});
}

export function isUnionOfOne(ast: SchemaAST.AST): boolean {
	const real = SchemaAST.isUnion(ast) ? ast.types.filter((member) => !(SchemaAST.isNull(member) || SchemaAST.isUndefined(member))) : [];
	return SchemaAST.isUnion(ast) && (ast.types.length === 1 || (real.length === 1 && real.every(isUnionOfOne)));
}
