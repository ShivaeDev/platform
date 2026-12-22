import {
	isArrowFunction,
	isCallExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isMethodDeclaration,
	type Node,
} from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { wrapsEffectFunction } from "#ts7/frameworkCallback.ts";

function effectBody(checker: Checker, node: Node): boolean {
	if ((isFunctionDeclaration(node) || isFunctionExpression(node) || isMethodDeclaration(node)) && node.asteriskToken !== undefined) {
		return true;
	}
	return (
		(isArrowFunction(node) || isFunctionExpression(node)) && isCallExpression(node.parent) && wrapsEffectFunction(checker, node.parent.expression)
	);
}

export function plainFunction(checker: Checker, fn: Node): boolean {
	for (let node: Node | undefined = fn; node !== undefined; node = node.parent) {
		if (effectBody(checker, node)) {
			return false;
		}
	}
	return true;
}
