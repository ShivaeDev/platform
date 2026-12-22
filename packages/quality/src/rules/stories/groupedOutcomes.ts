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
import { crossedLoops } from "#rules/stories/crossedLoops.ts";
import { storySources } from "#rules/stories/sources.ts";
import { nodesWhere, syntaxFindings } from "#rules/stories/syntax.ts";
import { storyProgram } from "#storyProgram.ts";

const MESSAGE =
	'Checks several outcomes with consecutive expect(yield* …) lines. Let the story\'s words lead: yield* outcomes([["label", () => readout(), expected], …]) from @shivaedev/test-story/server/outcomes.ts, one row per outcome. A value that the story already holds stands in place of the readout. Keep a plain expect for a single outcome.';

const CROSSED =
	"Runs the same rows through a second story or against a second list of rows. Act once per row and check every observer in one story with outcomes; try a second dimension on one row only.";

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
	check: Effect.fn("Stories.check")(function* (inputs) {
		const stories = yield* storySources(inputs);
		const { origin } = yield* storyProgram(inputs);
		function crossed(tree: SourceFile): readonly Node[] {
			return crossedLoops(
				tree,
				nodesWhere(tree, isCallExpression).filter(
					(call) => origin(call.expression) === "story" && !(isCallExpression(call.parent) && call.parent.expression === call),
				),
			);
		}
		return [...(yield* syntaxFindings(stories, runs, MESSAGE)), ...(yield* syntaxFindings(stories, crossed, CROSSED))];
	}),
	description:
		"Several outcomes after one action are rows of one outcomes call, so the story's words lead each line, and no list of rows runs through a second story or against a second list.",
	id: "tests/grouped-outcomes",
});
