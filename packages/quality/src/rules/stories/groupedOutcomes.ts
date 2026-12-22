import {
	type Expression,
	isBlock,
	isCallExpression,
	isExpressionStatement,
	isPropertyAccessExpression,
	isYieldExpression,
	type Node,
	type SourceFile,
	type Statement,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { defineRule } from "#rule.ts";
import { storySources } from "#rules/stories/sources.ts";
import { nodesWhere, syntaxFindings } from "#rules/stories/syntax.ts";

const MESSAGE =
	'Checks several outcomes with consecutive expect(yield* …) lines. Let the story\'s words lead: yield* outcomes([["label", () => readout(), expected], …]) from @shivaedev/test-story/server/outcomes.ts, one row per outcome. A value that the story already holds stands in place of the readout. Keep a plain expect for a single outcome.';

function yields(node: Node): boolean {
	return isYieldExpression(node) || node.forEachChild(yields) === true;
}

// The `yield* order()` of `expect((yield* order()).lines).not.toContain("tea")`.
function subjectOf(check: Expression): Expression | undefined {
	if (isCallExpression(check) && check.expression.getText() === "expect") {
		return check.arguments[0];
	}
	return isCallExpression(check) || isPropertyAccessExpression(check) ? subjectOf(check.expression) : undefined;
}

function checksOutcome(statement: Statement | undefined): boolean {
	const subject = statement !== undefined && isExpressionStatement(statement) ? subjectOf(statement.expression) : undefined;
	return subject !== undefined && yields(subject);
}

function runs(source: SourceFile): readonly Node[] {
	return nodesWhere(source, isBlock).flatMap(({ statements }) =>
		statements.filter(
			(statement, index) => checksOutcome(statement) && checksOutcome(statements[index + 1]) && !checksOutcome(statements[index - 1]),
		),
	);
}

export const groupedOutcomes = defineRule({
	check: (inputs) => Effect.flatMap(storySources(inputs), (stories) => syntaxFindings(stories, runs, MESSAGE)),
	description: "Several outcomes after one action are rows of one outcomes call, so the story's words lead each line.",
	id: "tests/grouped-outcomes",
});
