import { type Expression, isCallExpression, isPropertyAccessExpression, type Node } from "@typescript/native/ast";
import { Effect } from "effect";
import { defineRule } from "#rule.ts";
import { storySources } from "#rules/stories/sources.ts";
import { memberName, nodesWhere, numericValue, syntaxFindings } from "#rules/stories/syntax.ts";

const MESSAGE =
	'Passes a number to toBe or toHaveLength. Assert the observed items, or give the number a name that comes from the story\'s inputs or the product. For HTTP statuses, import * as HttpStatus from "effect/http/HttpStatus" and use HttpStatus.fromLiteral("NotFound"), for example.';

// The `run.exitCode` of `expect(run.exitCode).not.toBe(2)`.
function subjectOf(matcher: Expression): Expression | undefined {
	if (isPropertyAccessExpression(matcher)) {
		return subjectOf(matcher.expression);
	}
	return isCallExpression(matcher) ? matcher.arguments[0] : undefined;
}

function numericAssertion(node: Node): boolean {
	const [expected] = isCallExpression(node) ? node.arguments : [];
	return (
		isCallExpression(node)
		&& expected !== undefined
		&& ["toBe", "toHaveLength"].includes(memberName(node.expression) ?? "")
		&& (numericValue(expected) ?? 0) !== 0
		&& !/\bexitCode$/u.test(subjectOf(node.expression)?.getText() ?? "")
	);
}

export const namedValues = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		return yield* syntaxFindings(yield* storySources(inputs), (tree) => nodesWhere(tree, numericAssertion), MESSAGE);
	}),
	description: "Stories assert observed items or named values instead of bare counts and numbers.",
	id: "tests/named-values",
});
