import {
	type Expression,
	isArrowFunction,
	isCallExpression,
	isFunctionExpression,
	isObjectLiteralExpression,
	type Node,
} from "@typescript/native/ast";
import type { fakeReferences } from "#imports/fakeReferences.ts";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

export function fakeImplementation(expression: Expression, references: ReturnType<typeof fakeReferences>, seen = new Set<Node>()): boolean {
	const node = unwrapped(expression);
	if (seen.has(node) || references.owner(node) !== undefined) {
		return false;
	}
	seen.add(node);
	if (isObjectLiteralExpression(node) || isArrowFunction(node) || isFunctionExpression(node)) {
		return true;
	}
	if (isCallExpression(node)) {
		const name = memberName(node.expression);
		if (name === "of" || name === "succeed" || name === "sync" || name === "map" || name === "gen") {
			return node.arguments.some((argument) => fakeImplementation(argument, references, seen));
		}
		return name === "fail" || name === "die" || name === "fn";
	}
	const value = references.initializer(node);
	return value !== undefined && fakeImplementation(value, references, seen);
}
