import { type Schema, SchemaAST } from "effect";

export const OWNER = "@shivaedev/sql/owner";
export const BELONGS = "@shivaedev/sql/belongsTo";

// A check or a union around a marked schema hides its annotations from resolveAnnotations, and a lost mark would keep the rows out of the person's erasure.
function isMarked(ast: SchemaAST.AST, mark: string): boolean {
	return (
		ast.annotations?.[mark] === true
		|| SchemaAST.resolve(ast)?.[mark] === true
		|| (SchemaAST.isUnion(ast) && ast.types.some((type) => isMarked(type, mark)))
	);
}

export function markedColumns(fields: Schema.Struct.Fields, mark: string) {
	return Object.entries(fields).flatMap(([name, schema]) => (isMarked(schema.ast, mark) ? [name] : []));
}

export function keeperColumns(fields: Schema.Struct.Fields) {
	const owners = markedColumns(fields, OWNER);
	return owners.length === 0 ? markedColumns(fields, BELONGS) : owners;
}
