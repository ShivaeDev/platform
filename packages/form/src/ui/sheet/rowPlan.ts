import { Schema, SchemaAST } from "effect";
import { limitOf, membersOf } from "#ui/schema/checks.ts";
import { planOf } from "#ui/schema/planOf.ts";
import { accepts } from "#ui/state/accepts.ts";

// How the rows of a list are read and checked.
export function rowPlan(ast: SchemaAST.AST) {
	const list = membersOf(ast).find((member) => SchemaAST.isArrays(member)) ?? ast;
	const given = SchemaAST.isArrays(list) ? list.rest[0] : undefined;
	// The type of fromFile takes no other list, so the one without fields is never read.
	const item = given !== undefined && SchemaAST.isObjects(given) ? given : Schema.Struct({}).ast;
	return {
		accepts: accepts(Schema.make(item)),
		acceptsAll: accepts(Schema.make(list)),
		most: Number(limitOf(list, "maxLength") ?? Number.POSITIVE_INFINITY),
		plan: planOf(item),
	};
}
export type RowPlan = ReturnType<typeof rowPlan>;
