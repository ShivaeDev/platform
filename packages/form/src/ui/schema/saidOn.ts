import { Predicate, SchemaAST } from "effect";
import { itemOf, membersOf } from "#ui/schema/checks.ts";

export function titleOf({ annotations, checks }: SchemaAST.AST): string | undefined {
	return [...(checks ?? []).map((check) => check.annotations), annotations].map((each) => each?.title).findLast(Predicate.isString);
}

// What is said at a field's key is said to whoever fills it in. Two fields of one type would share the words of that type.
export function saidAtKey(ast: SchemaAST.AST) {
	const real = membersOf(ast).filter((each) => !(SchemaAST.isNull(each) || SchemaAST.isUndefined(each)));
	const said = { ...(real.length === 1 ? real[0]?.context?.annotations : {}), ...ast.context?.annotations };
	return { description: textIn(said.description), title: textIn(said.title) };
}

// A schema whose values have a control of their own, such as a photo's, says so itself, also inside a list.
export function controlOf(ast: SchemaAST.AST): string | undefined {
	const real = membersOf(ast).filter((each) => !(SchemaAST.isNull(each) || SchemaAST.isUndefined(each)));
	const all = [ast, ...real, ...real.flatMap((each) => itemOf(each) ?? [])];
	return all.map((each) => textIn(SchemaAST.resolve(each)?.["~@shivaedev/form/kind"])).find((each) => each !== undefined);
}

function textIn(said: unknown) {
	return Predicate.isString(said) ? said : undefined;
}

export function titlesOf(members: readonly SchemaAST.AST[]) {
	return new Map(
		members.flatMap((each) => {
			const title = titleOf(each);
			return title !== undefined && SchemaAST.isLiteral(each) ? [[each.literal, title] as const] : [];
		}),
	);
}
