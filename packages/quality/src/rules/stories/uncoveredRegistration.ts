import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isFunctionLike,
	isIdentifier,
	isPropertyAccessExpression,
	isStringLiteralLikeNode,
	isTemplateExpression,
	type Node,
} from "@typescript/native/ast";
import type { StoryProgram } from "#storyProgram.ts";

type OriginOf = StoryProgram["origin"];

const TEST = /^(?:it|test)$/u;

function namesTest(node: Expression): boolean {
	if (isPropertyAccessExpression(node)) {
		return node.name.text === "it" || namesTest(node.expression);
	}
	return isIdentifier(node) && TEST.test(node.text);
}

// A test of a runner under another name: `scenario("ships", () => {})`, `layer(live)("ships", () => {})` or `serverIt.live("ships", () => {})`.
function testShaped({ arguments: [title, ...rest], expression }: CallExpression, origin: OriginOf): boolean {
	return (
		(!isPropertyAccessExpression(expression) || /^\w+It\./u.test(expression.getText()))
		&& title !== undefined
		&& (isStringLiteralLikeNode(title) || isTemplateExpression(title))
		&& rest.some((argument) => origin(argument) === "function")
	);
}

// Outside every story and every function but the body of a suite
function declares(node: Node, origin: OriginOf): boolean {
	for (let current = node.parent; current !== undefined; current = current.parent) {
		if (
			(isCallExpression(current) && origin(current.expression) === "story")
			|| (isFunctionLike(current) && !(isCallExpression(current.parent) && origin(current.parent.expression) === "suite"))
		) {
			return false;
		}
	}
	return true;
}

export function uncoveredRegistration(call: CallExpression, originOf: OriginOf): boolean {
	const origin = originOf(call.expression);
	return origin !== "story" && origin !== "suite" && (namesTest(call.expression) || testShaped(call, originOf)) && declares(call, originOf);
}
