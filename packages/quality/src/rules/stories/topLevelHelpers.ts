import {
	type Expression,
	isArrowFunction,
	isCallExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isVariableStatement,
	type Node,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

function functionValue(value: Expression): boolean {
	const node = unwrapped(value);
	if (isArrowFunction(node) || isFunctionExpression(node)) {
		return true;
	}
	return (
		isCallExpression(node)
		&& (["fn", "fnUntraced"].includes(memberName(node.expression) ?? "") || (isCallExpression(node.expression) && functionValue(node.expression)))
	);
}

export function topLevelHelpers(tree: Tree): readonly Node[] {
	return tree.statements.flatMap((statement): readonly Node[] => {
		if (isFunctionDeclaration(statement)) {
			return statement.body === undefined ? [] : [statement.name ?? statement];
		}
		return isVariableStatement(statement)
			? statement.declarationList.declarations.flatMap(({ initializer, name }) =>
					initializer !== undefined && functionValue(initializer) ? [name] : [],
				)
			: [];
	});
}
