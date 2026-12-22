import { type Expression, isAccessExpression, isCallExpression, isIdentifier, type Node } from "@typescript/native/ast";
import { Effect } from "effect";
import { defineRule } from "#rule.ts";
import { storySources } from "#rules/stories/sources.ts";
import { memberName, nodesWhere, numericValue, syntaxFindings, unwrapped } from "#ts7/rules/stories/syntax.ts";

const MESSAGE =
	'Passes a number to toBe or toHaveLength. Assert the observed items, or give the number a name that comes from the story\'s inputs or the product. For HTTP statuses, import * as HttpStatus from "effect/http/HttpStatus" and use HttpStatus.fromLiteral("NotFound"), for example.';

// The `exitCode` of `expect(run.exitCode).not.toBe(2)`.
function exitCodeSubject(matcher: Expression): boolean {
	let node = unwrapped(matcher);
	while (isAccessExpression(node)) {
		node = unwrapped(node.expression);
	}
	const subject = isCallExpression(node) ? node.arguments[0] : undefined;
	return subject !== undefined && (isIdentifier(subject) ? subject.text : memberName(subject)) === "exitCode";
}

function numericAssertion(node: Node): boolean {
	return (
		isCallExpression(node)
		&& ["toBe", "toHaveLength"].includes(memberName(node.expression) ?? "")
		&& node.arguments.some((argument) => (numericValue(argument) ?? 0) !== 0)
		&& !exitCodeSubject(node.expression)
	);
}

export const namedValues = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		return yield* syntaxFindings(yield* storySources(inputs), (tree) => nodesWhere(tree, numericAssertion), MESSAGE);
	}),
	description: "Stories assert observed items or named values instead of bare counts and numbers.",
	id: "tests/named-values",
});
