import {
	type CallExpression,
	type Expression,
	isBlock,
	isCallExpression,
	isCaseClause,
	isDefaultClause,
	isElementAccessExpression,
	isExpressionStatement,
	isFunctionLike,
	isIdentifier,
	isModuleBlock,
	isPropertyAccessExpression,
	isSourceFile,
	isYieldExpression,
	type Node,
	type SourceFile,
	type Statement,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { defineRule } from "#rule.ts";
import { crossedLoops } from "#rules/stories/crossedLoops.ts";
import { importBindings } from "#rules/stories/importBindings.ts";
import { storySources } from "#rules/stories/sources.ts";
import { memberName, nodesWhere, syntaxFindings, unwrapped } from "#rules/stories/syntax.ts";
import { storyProgram } from "#storyProgram.ts";

const MESSAGE =
	'Checks several outcomes with consecutive expect(yield* …) lines. Let the story\'s words lead: yield* outcomes([["label", () => readout(), expected], …]) from @shivaedev/test-story/server/outcomes.ts, one row per outcome. A value that the story already holds stands in place of the readout. Keep a plain expect for a single outcome.';

const CROSSED =
	"Runs the same rows through a second story or against a second list of rows. Act once per row and check every observer in one story with outcomes; try a second dimension on one row only.";

const EXPECT_MODULES = new Set(["vitest", "@effect/vitest"]);

function yields(node: Node): boolean {
	return (
		(isYieldExpression(node) && node.asteriskToken !== undefined)
		|| (!isFunctionLike(node) && node.forEachChild((child) => yields(child) || undefined) === true)
	);
}

function expectNames(source: SourceFile): ReadonlySet<string> {
	const imported = [...importBindings(source)].filter(([, binding]) => binding.imported === "expect" && EXPECT_MODULES.has(binding.module));
	return new Set(["expect", ...imported.map(([local]) => local)]);
}

function expectCall(node: Expression, names: ReadonlySet<string>): CallExpression | undefined {
	const value = unwrapped(node);
	if (isCallExpression(value)) {
		const callee = unwrapped(value.expression);
		const receiver = isPropertyAccessExpression(callee) && memberName(callee) === "soft" ? unwrapped(callee.expression) : callee;
		return isIdentifier(receiver) && names.has(receiver.text) ? value : expectCall(value.expression, names);
	}
	return isPropertyAccessExpression(value) || isElementAccessExpression(value) ? expectCall(value.expression, names) : undefined;
}

function statementsOf(node: Node): readonly Statement[] {
	return isBlock(node) || isSourceFile(node) || isCaseClause(node) || isDefaultClause(node) || isModuleBlock(node) ? node.statements : [];
}

function consecutiveChecks(source: SourceFile): readonly Node[] {
	const names = expectNames(source);
	function checksYield(statement: Statement | undefined): boolean {
		const subject = statement !== undefined && isExpressionStatement(statement) ? expectCall(statement.expression, names)?.arguments[0] : undefined;
		return subject !== undefined && yields(subject);
	}
	const runs: Node[] = [];
	function visit(node: Node): void {
		const statements = statementsOf(node);
		for (const [index, statement] of statements.entries()) {
			if (checksYield(statement) && checksYield(statements[index + 1]) && !checksYield(statements[index - 1])) {
				runs.push(statement);
			}
		}
		node.forEachChild(visit);
	}
	visit(source);
	return runs;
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
		return [...(yield* syntaxFindings(stories, consecutiveChecks, MESSAGE)), ...(yield* syntaxFindings(stories, crossed, CROSSED))];
	}),
	description:
		"Several outcomes after one action are rows of one outcomes call, so the story's words lead each line, and no list of rows runs through a second story or against a second list.",
	id: "tests/grouped-outcomes",
});
