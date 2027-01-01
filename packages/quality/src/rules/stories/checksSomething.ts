import { Effect } from "effect";
import {
	type CallExpression,
	isArrowFunction,
	isCallExpression,
	isFunctionLike,
	isIdentifier,
	isLiteralExpression,
	isPropertyAccessExpression,
	isVariableDeclaration,
	isYieldExpression,
	type Node,
	SyntaxKind,
} from "typescript/ast";
import type { Checker } from "typescript/sync";
import { lineOf } from "#compiler/nodes.ts";
import { symbolAt } from "#compiler/symbols.ts";
import { type Trace, trace } from "#compiler/trace.ts";
import { isTestCode, testName } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";
import { checkSubject } from "#rules/stories/checkSubject.ts";
import { type ImportBindings, importBindings } from "#rules/stories/importBindings.ts";
import { lastName } from "#rules/stories/lastName.ts";
import { rootName } from "#rules/stories/rootName.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";
import { storyProgram } from "#storyProgram.ts";

const EXPECTS = /^(?:expect|expectTypeOf)$/u;
const CHECKS = /^(?:assert|assertType|outcomes)$/u;
// A kit's word that fails until the page or the engine shows what it names, such as find, gone, sees and untilShows.
const AWAITS = /^(?:finds?|gone|sees?|until|waitsFor)(?![a-z])/u;
const RUNNER = /^(?:it|test)$/u;

const MESSAGE =
	"Checks nothing, so it passes whatever the code does. State what the title claims: expect(yield* savedNotes()).toStrictEqual([…]) for one thing, outcomes from @shivaedev/test-story/server/outcomes.ts for several. If it claims that something is refused, check the refusal and what stayed as it was.";

function plainTest(call: CallExpression, bindings: ImportBindings): boolean {
	const { imported = "", module = "" } = bindings.get(rootName(call.expression)?.text ?? "") ?? {};
	return RUNNER.test(imported) && module.endsWith("vitest");
}

function constant(node: Node): boolean {
	return isLiteralExpression(node) || node.kind === SyntaxKind.TrueKeyword || node.kind === SyntaxKind.FalseKeyword;
}

function awaited({ parent }: CallExpression): boolean {
	return isYieldExpression(parent) || isArrowFunction(parent);
}

function checks(call: CallExpression): boolean {
	const root = rootName(call.expression);
	if (EXPECTS.test(root?.text ?? "")) {
		const subject = checkSubject(call);
		return (call.expression !== root || isPropertyAccessExpression(call.parent)) && !(subject !== undefined && constant(subject));
	}
	return CHECKS.test(root?.text ?? "") || (awaited(call) && AWAITS.test(lastName(call.expression) ?? ""));
}

function reads(node: Node, from: Trace<true>, checker: Checker): true | undefined {
	if (isCallExpression(node) && checks(node)) {
		return true;
	}
	if (isIdentifier(node)) {
		return from.symbol(symbolAt(checker, node));
	}
	if ((isFunctionLike(node) || isVariableDeclaration(node)) && !isTestCode(node.getSourceFile().fileName)) {
		return undefined;
	}
	return node.forEachChild((child) => from.node(child));
}

export const checksSomething = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const { checker, origin, trees } = yield* storyProgram(inputs);
		const checked = trace<true>(checker, (node, from) => reads(node, from, checker));
		return inputs.sources.flatMap(({ path }) => {
			const name = testName(path);
			const tree = trees.get(path);
			if (name === undefined || tree === undefined || name.modifiers.includes("typecheck")) {
				return [];
			}
			const bindings = importBindings(tree);
			return nodesWhere(tree, isCallExpression)
				.filter((call) => origin(call.expression) === "story" || plainTest(call, bindings))
				.filter((call) => call.arguments.some((body) => isFunctionLike(body) && checked.node(body) === undefined))
				.map((call) => ({ file: path, line: lineOf(tree, call), message: MESSAGE }));
		});
	}),
	description:
		"Every test checks what its title claims.\n\nA check is expect with a matcher, outcomes, assert, or a verb that fails until something shows, such as find, gone, sees and untilShows. It may stand in a function that the test calls. An expect about a constant, such as expect(true), checks nothing.",
	id: "tests/checks-something",
});
