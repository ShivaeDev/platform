import { Effect } from "effect";
import {
	isArrowFunction,
	isBlock,
	isCallExpression,
	isExpressionStatement,
	isYieldExpression,
	type Node,
	type SourceFile,
	type Statement,
} from "typescript/ast";
import { testName } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";
import { calledName } from "#rules/stories/calledName.ts";
import { checkSubject } from "#rules/stories/checkSubject.ts";
import { conditionalExpectations } from "#rules/stories/conditionalExpectations.ts";
import { crossedLoops } from "#rules/stories/crossedLoops.ts";
import { outcomeRows } from "#rules/stories/outcomeRows.ts";
import { storySources } from "#rules/stories/sources.ts";
import { nodesWhere, syntaxFindings, unwrapped } from "#rules/stories/syntax.ts";
import { storyProgram } from "#storyProgram.ts";

const MESSAGE =
	'Checks several outcomes with consecutive expect(yield* …) lines. Let the story\'s words lead: yield* outcomes([["label", () => readout(), expected], …]) from @shivaedev/test-story/server/outcomes.ts, one row per outcome. A value that the story already holds stands in place of the readout. Keep a plain expect for a single outcome.';

const CROSSED =
	"Runs the same rows through a second story or against a second list of rows. Act once per row and check every observer in one story with outcomes; try a second dimension on one row only.";

const HELD =
	'Wraps a value that the story already holds in an Effect. Put the value itself in the row: ["label", report, expected] instead of ["label", () => Effect.succeed(report), expected]. When an earlier row changes the value, write () => report.';

const PLAIN =
	'Wraps a plain function in Effect.sync. Put the function itself in the row: ["label", notice, expected] instead of ["label", () => Effect.sync(notice), expected]. The function runs when its row is checked.';

const CONDITIONAL =
	"Chooses the expected value with a condition, so the reader has to work out what this case claims. Write each expected value beside its input in the rows that the test runs through, or tell the cases as separate stories.";

function yields(node: Node): boolean {
	return isYieldExpression(node) || node.forEachChild(yields) === true;
}

function checksOutcome(statement: Statement | undefined): boolean {
	const subject = statement !== undefined && isExpressionStatement(statement) ? checkSubject(statement.expression) : undefined;
	return subject !== undefined && yields(subject);
}

function runs(source: SourceFile): readonly Node[] {
	return nodesWhere(source, isBlock).flatMap(({ statements }) =>
		statements.filter(
			(statement, index) => checksOutcome(statement) && checksOutcome(statements[index + 1]) && !checksOutcome(statements[index - 1]),
		),
	);
}

function wrappedIn(wrapper: "Effect.succeed" | "Effect.sync") {
	return (tree: SourceFile): readonly Node[] =>
		outcomeRows(tree).flatMap(({ source }) => {
			const body = source !== undefined && isArrowFunction(source) && !isBlock(source.body) ? unwrapped(source.body) : undefined;
			return source !== undefined && body !== undefined && isCallExpression(body) && calledName(body) === wrapper ? [source] : [];
		});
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
		const tests = inputs.sources.filter(({ path }) => testName(path) !== undefined);
		return [
			...(yield* syntaxFindings(stories, runs, MESSAGE)),
			...(yield* syntaxFindings(stories, crossed, CROSSED)),
			...(yield* syntaxFindings(tests, wrappedIn("Effect.succeed"), HELD)),
			...(yield* syntaxFindings(tests, wrappedIn("Effect.sync"), PLAIN)),
			...(yield* syntaxFindings(tests, conditionalExpectations, CONDITIONAL)),
		];
	}),
	description:
		"Several outcomes after one action are rows of one outcomes call, so the story's words lead each line. A row holds the value or the function that reads it, every expected value is written out, and no list of rows runs through a second story or against a second list.",
	id: "tests/grouped-outcomes",
});
