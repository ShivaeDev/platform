import {
	isArrayBindingPattern,
	isArrayLiteralExpression,
	isBindingElement,
	isCallExpression,
	isElementAccessExpression,
	isIdentifier,
	isObjectBindingPattern,
	isParameterDeclaration,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isVariableDeclaration,
	isYieldExpression,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt, targetOf } from "#compiler/symbols.ts";

export function frameworkOwner(
	checker: Checker,
	node: Node,
	local: ReadonlySet<SourceFile>,
	callback: (node: Node) => boolean,
	seen = new Set<Node>(),
): boolean {
	if (seen.has(node)) {
		return false;
	}
	seen.add(node);
	if (isArrayLiteralExpression(node)) {
		return true;
	}
	if (isYieldExpression(node)) {
		return node.expression !== undefined && frameworkOwner(checker, node.expression, local, callback, seen);
	}
	if (isPropertyAccessExpression(node) || isElementAccessExpression(node) || isCallExpression(node) || isParenthesizedExpression(node)) {
		return frameworkOwner(checker, node.expression, local, callback, seen);
	}
	if (!isIdentifier(node)) {
		return false;
	}
	const symbol = symbolAt(checker, node);
	const target = symbol === undefined ? undefined : targetOf(checker, symbol);
	return declarationsOf(target).some((declaration) => {
		if (!local.has(declaration.getSourceFile())) {
			return true;
		}
		if (isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
			return frameworkOwner(checker, declaration.initializer, local, callback, seen);
		}
		let parameter: Node = declaration;
		while (isBindingElement(parameter) || isObjectBindingPattern(parameter) || isArrayBindingPattern(parameter)) {
			parameter = parameter.parent;
		}
		return isParameterDeclaration(parameter) && callback(parameter.parent);
	});
}
