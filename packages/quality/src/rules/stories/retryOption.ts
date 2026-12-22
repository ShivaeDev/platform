import {
	type Expression,
	isComputedPropertyName,
	isConditionalExpression,
	isIdentifier,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isSpreadAssignment,
	isStringLiteralLikeNode,
	isVariableDeclaration,
	type Node,
	type PropertyName,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { targetAt } from "#compiler/symbols.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

function retryKey(name: PropertyName | undefined): boolean {
	if (name === undefined) {
		return false;
	}
	const key = isComputedPropertyName(name) ? unwrapped(name.expression) : name;
	return (isIdentifier(key) && !isComputedPropertyName(name) && key.text === "retry") || (isStringLiteralLikeNode(key) && key.text === "retry");
}

function initializers(node: Expression, checker: Checker): readonly Expression[] {
	if (!(isIdentifier(node) || isPropertyAccessExpression(node))) {
		return [];
	}
	return declarationsOf(targetAt(checker, node)).flatMap((declaration) =>
		(isVariableDeclaration(declaration) || isPropertyAssignment(declaration)) && declaration.initializer !== undefined
			? [declaration.initializer]
			: [],
	);
}

export function retryOption(checker: Checker) {
	function visit(expression: Expression, seen: Set<Node>): boolean {
		const node = unwrapped(expression);
		if (seen.has(node)) {
			return false;
		}
		seen.add(node);
		if (isObjectLiteralExpression(node)) {
			return node.properties.some(
				(property) => ("name" in property && retryKey(property.name)) || (isSpreadAssignment(property) && visit(property.expression, seen)),
			);
		}
		if (isConditionalExpression(node)) {
			return visit(node.whenTrue, seen) || visit(node.whenFalse, seen);
		}
		return initializers(node, checker).some((value) => visit(value, seen));
	}
	return (expression: Expression) => visit(expression, new Set());
}
