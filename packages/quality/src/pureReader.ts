import {
	type ArrowFunction,
	type CallExpression,
	type FunctionDeclaration,
	type FunctionExpression,
	isArrowFunction,
	isAwaitExpression,
	isBinaryExpression,
	isBlock,
	isCallExpression,
	isDeleteExpression,
	isElementAccessExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isJsxElement,
	isJsxFragment,
	isJsxSelfClosingElement,
	isNewExpression,
	isPostfixUnaryExpression,
	isPrefixUnaryExpression,
	isPropertyAccessExpression,
	isReturnStatement,
	isThrowStatement,
	isVariableDeclaration,
	isYieldExpression,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

function functionOf(name: Node): FunctionDeclaration | ArrowFunction | FunctionExpression | undefined {
	const declaration = name.parent;
	if (isFunctionDeclaration(declaration)) {
		return declaration;
	}
	const value = isVariableDeclaration(declaration) ? declaration.initializer : undefined;
	const node = value === undefined ? undefined : unwrapped(value);
	return node !== undefined && (isArrowFunction(node) || isFunctionExpression(node)) ? node : undefined;
}

function action(node: Node, readCall: (call: CallExpression) => boolean): boolean {
	if (
		((isArrowFunction(node) || isFunctionExpression(node) || isFunctionDeclaration(node))
			&& (node.asteriskToken !== undefined || node.modifiers?.some((modifier) => modifier.kind === SyntaxKind.AsyncKeyword)))
		|| isJsxElement(node)
		|| isJsxSelfClosingElement(node)
		|| isJsxFragment(node)
		|| isAwaitExpression(node)
		|| isYieldExpression(node)
		|| isNewExpression(node)
		|| isThrowStatement(node)
		|| isDeleteExpression(node)
		|| isPostfixUnaryExpression(node)
		|| (isPrefixUnaryExpression(node) && [SyntaxKind.PlusPlusToken, SyntaxKind.MinusMinusToken].includes(node.operator))
		|| (isBinaryExpression(node) && node.operatorToken.kind >= SyntaxKind.EqualsToken && node.operatorToken.kind <= SyntaxKind.CaretEqualsToken)
	) {
		return true;
	}
	return isCallExpression(node) && !readCall(node);
}

export function pureReader(name: Node, readCall: (call: CallExpression) => boolean): boolean {
	const fn = functionOf(name);
	if (fn?.body === undefined || fn.asteriskToken !== undefined || fn.modifiers?.some((modifier) => modifier.kind === SyntaxKind.AsyncKeyword)) {
		return false;
	}
	let returns = !isBlock(fn.body);
	let acts = false;
	let reads = false;
	function visit(node: Node): void {
		returns ||= isReturnStatement(node) && node.expression !== undefined;
		acts ||= action(node, readCall);
		reads ||= isPropertyAccessExpression(node) || isElementAccessExpression(node) || isBinaryExpression(node);
		node.forEachChild(visit);
	}
	for (const parameter of fn.parameters) {
		visit(parameter);
	}
	visit(fn.body);
	return returns && reads && !acts;
}
