import { type Expression, isCallExpression, isConditionalExpression, isPropertyAccessExpression, type Node, type SourceFile } from "typescript/ast";
import { checkSubject } from "#rules/stories/checkSubject.ts";
import { outcomeRows } from "#rules/stories/outcomeRows.ts";
import { nodesWhere, unwrapped } from "#rules/stories/syntax.ts";

function matcherArguments(tree: SourceFile): readonly Expression[] {
	return nodesWhere(tree, isCallExpression).flatMap((call) =>
		isPropertyAccessExpression(call.expression) && checkSubject(call.expression) !== undefined ? [...call.arguments] : [],
	);
}

export function conditionalExpectations(tree: SourceFile): readonly Node[] {
	const rows = outcomeRows(tree).flatMap(({ expected }) => (expected === undefined ? [] : [expected]));
	return [...matcherArguments(tree), ...rows].filter((expected) => isConditionalExpression(unwrapped(expected)));
}
