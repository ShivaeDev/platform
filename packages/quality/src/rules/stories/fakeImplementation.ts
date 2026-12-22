import { type Expression, isArrowFunction, isCallExpression, isFunctionExpression, isObjectLiteralExpression } from "@typescript/native/ast";
import type { fakeReferences } from "#imports/fakeReferences.ts";
import { memberName, unwrapped } from "#rules/stories/syntax.ts";

const WRAPPERS = new Set(["gen", "map", "of", "succeed", "sync"]);
const FAILURES = new Set(["die", "fail"]);

export function fakeImplementation(expression: Expression, references: ReturnType<typeof fakeReferences>): boolean {
	const node = unwrapped(expression);
	if (references.owner(node) !== undefined) {
		return false;
	}
	if (isObjectLiteralExpression(node) || isArrowFunction(node) || isFunctionExpression(node)) {
		return true;
	}
	if (isCallExpression(node)) {
		const name = memberName(node.expression) ?? "";
		return FAILURES.has(name) || (WRAPPERS.has(name) && node.arguments.some((argument) => fakeImplementation(argument, references)));
	}
	const value = references.initializer(node);
	return value !== undefined && fakeImplementation(value, references);
}
