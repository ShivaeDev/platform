import { type Expression, isArrowFunction, isCallExpression, isFunctionExpression, isIdentifier, type Node } from "typescript/ast";
import type { Checker } from "typescript/sync";
import { effectApi, resolvedValue } from "#serviceModelSyntax.ts";

export function wrapsEffectFunction(checker: Checker, expression: Expression): boolean {
	let callee = expression;
	let value: Node = isIdentifier(callee) ? resolvedValue(checker, callee) : callee;
	while (isCallExpression(value)) {
		if (value.arguments.some((argument) => checker.getTypeAtLocation(argument).getCallSignatures().length > 0)) {
			return false;
		}
		callee = value.expression;
		value = isIdentifier(callee) ? resolvedValue(checker, callee) : callee;
	}
	return effectApi(checker, callee, "fn") || effectApi(checker, callee, "fnUntraced");
}

// The function that a callback is handed to chooses its arguments.
export function frameworkCallback(checker: Checker, node: Node): boolean {
	return (
		(isArrowFunction(node) || isFunctionExpression(node)) && isCallExpression(node.parent) && !wrapsEffectFunction(checker, node.parent.expression)
	);
}
