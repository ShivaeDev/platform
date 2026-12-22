import {
	type Expression,
	getCombinedNodeFlags,
	type Identifier,
	isCallExpression,
	isIdentifier,
	isNewExpression,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isShorthandPropertyAssignment,
	isVariableDeclaration,
	type Node,
	NodeFlags,
	type VariableDeclaration,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { isFunctionLike } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";

function unparenthesized(node: Expression): Expression {
	return isParenthesizedExpression(node) ? unparenthesized(node.expression) : node;
}

function enclosingFunction(node: Node): Node | undefined {
	for (let parent = node.parent; parent !== undefined; parent = parent.parent) {
		if (isFunctionLike(parent)) {
			return parent;
		}
	}
	return undefined;
}

function earlierWrite(node: Identifier): boolean {
	const call = node.parent;
	return (
		isCallExpression(call)
		&& call.arguments[0] === node
		&& isPropertyAccessExpression(call.expression)
		&& call.expression.expression.getText() === "Object"
		&& ["assign", "defineProperty"].includes(call.expression.name.text)
	);
}

function usedBefore(checker: Checker, declaration: VariableDeclaration, write: Node): boolean {
	const symbol = symbolAt(checker, declaration.name);
	function visit(node: Node): boolean {
		if (node.pos >= write.pos) {
			return false;
		}
		if (isIdentifier(node) && node !== declaration.name) {
			const referred = isShorthandPropertyAssignment(node.parent) ? checker.getShorthandAssignmentValueSymbol(node.parent) : symbolAt(checker, node);
			if (referred === symbol && !earlierWrite(node)) {
				return true;
			}
		}
		return node.forEachChild(visit) ?? false;
	}
	return visit(declaration.getSourceFile());
}

export function freshObject(checker: Checker, write: Node, target: Expression): boolean {
	const value = unparenthesized(target);
	if (isNewExpression(value)) {
		return true;
	}
	const declaration = isIdentifier(value) ? symbolAt(checker, value)?.valueDeclaration?.resolve() : undefined;
	return (
		declaration !== undefined
		&& isVariableDeclaration(declaration)
		&& (getCombinedNodeFlags(declaration) & NodeFlags.Const) !== 0
		&& declaration.initializer !== undefined
		&& isNewExpression(unparenthesized(declaration.initializer))
		&& enclosingFunction(declaration) === enclosingFunction(write)
		&& !usedBefore(checker, declaration, write)
	);
}
