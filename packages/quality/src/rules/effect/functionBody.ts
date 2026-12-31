import {
	type ConciseBody,
	type Expression,
	isArrowFunction,
	isFunctionDeclaration,
	isFunctionExpression,
	isIdentifier,
	isMethodDeclaration,
	isPrivateIdentifier,
	isPropertyAccessExpression,
	isVariableDeclaration,
	type Node,
	SyntaxKind,
} from "typescript/ast";
import type { Checker } from "typescript/sync";
import { declarationsAt } from "#compiler/nodes.ts";
import { symbolAt, targetOf } from "#compiler/symbols.ts";

function immediateBody(node: Node): ConciseBody | undefined {
	if (!(isFunctionDeclaration(node) || isMethodDeclaration(node) || isArrowFunction(node) || isFunctionExpression(node))) {
		return undefined;
	}
	if (
		node.modifiers?.some((modifier) => modifier.kind === SyntaxKind.AsyncKeyword)
		|| ("asteriskToken" in node && node.asteriskToken !== undefined)
	) {
		return undefined;
	}
	return node.body;
}

const OUTSIDE = /\/node_modules\/|\.d\.[cm]?ts$/u;

export function calledNode(callee: Expression): Expression {
	return isPropertyAccessExpression(callee) ? callee.name : callee;
}

export function functionBody(checker: Checker, expression: Expression, follows: boolean): ConciseBody | undefined {
	if (isArrowFunction(expression) || isFunctionExpression(expression)) {
		return immediateBody(expression);
	}
	const name = calledNode(expression);
	const symbol = isIdentifier(name) || isPrivateIdentifier(name) ? symbolAt(checker, name) : undefined;
	const target = symbol !== undefined && follows ? targetOf(checker, symbol) : symbol;
	const own = expression.getSourceFile().path;
	for (const declaration of declarationsAt(target, (path) => (follows ? !OUTSIDE.test(path) : path === own))) {
		if (isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
			return functionBody(checker, declaration.initializer, follows);
		}
		const body = immediateBody(declaration);
		if (body !== undefined) {
			return body;
		}
	}
	return undefined;
}
