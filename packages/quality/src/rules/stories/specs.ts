import {
	type CallExpression,
	type Expression,
	isArrowFunction,
	isCallExpression,
	isFunctionExpression,
	isFunctionLike,
	isIdentifier,
	isPropertyAccessExpression,
	isStringLiteralLikeNode,
	isTemplateExpression,
	type Node,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { importGraph } from "#imports/graph.ts";
import { lineOf } from "#imports/sites.ts";
import { packageOf } from "#imports/workspace.ts";
import { type TestName, testName } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";
import { type ImportBindings, importBindings } from "#rules/stories/importBindings.ts";
import { storyPrerequisites } from "#rules/stories/prerequisites.ts";
import { rootName } from "#rules/stories/rootName.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";
import { unitTests } from "#rules/stories/unitTests.ts";
import { type StoryProgram, storyProgram } from "#storyProgram.ts";

function namesTest(node: Expression): boolean {
	if (isIdentifier(node)) {
		return node.text === "it" || node.text === "test";
	}
	if (isPropertyAccessExpression(node)) {
		return node.name.text === "it" || namesTest(node.expression);
	}
	return isCallExpression(node) && namesTest(node.expression);
}

type OriginOf = StoryProgram["origin"];

function callback(node: Node, origin: OriginOf): boolean {
	return (
		isArrowFunction(node) || isFunctionExpression(node) || ((isIdentifier(node) || isPropertyAccessExpression(node)) && origin(node) === "function")
	);
}

function testShaped(call: CallExpression, origin: OriginOf): boolean {
	const title = call.arguments[0];
	return (
		title !== undefined
		&& (isStringLiteralLikeNode(title) || isTemplateExpression(title))
		&& call.arguments.slice(1).some((argument) => callback(argument, origin))
	);
}

function declarationScope(node: Node, origin: OriginOf): boolean {
	for (let current = node.parent; current !== undefined; current = current.parent) {
		if (isCallExpression(current) && origin(current.expression) === "story") {
			return false;
		}
		if (isFunctionLike(current) && (!isCallExpression(current.parent) || origin(current.parent.expression) !== "suite")) {
			return false;
		}
	}
	return true;
}

function uncoveredRegistration(call: CallExpression, originOf: OriginOf): boolean {
	const origin = originOf(call.expression);
	if (origin === "story" || origin === "suite") {
		return false;
	}
	return origin === "plain" || ((namesTest(call.expression) || testShaped(call, originOf)) && declarationScope(call, originOf));
}

const VITEST: ReadonlySet<string | undefined> = new Set(["vitest", "@effect/vitest"]);
const REGISTRARS: ReadonlySet<string | undefined> = new Set(["it", "test", "describe", "suite"]);

// A type check may call the test function of a kit, because that function is what it checks.
function registersWithVitest(call: CallExpression, bindings: ImportBindings): boolean {
	const imported = bindings.get(rootName(call.expression)?.text ?? "");
	return VITEST.has(imported?.module) && REGISTRARS.has(imported?.imported);
}

const WRAPPED =
	"Wraps a type check in a test, which Vitest never runs: the compiler alone checks a .typecheck file. Write the statements at the top level of the file, without it, test or describe.";

function plainMessage({ extension, kind, stem }: TestName): string {
	return `Declares tests without a test-story story kit. Drive the engine through the package's story kit: build it with storyKit from @shivaedev/test-story/server/storyKit.ts in src/test-support, and declare every test through the kit's it. If the code under test is pure, move the test to ${stem}.unit.${kind}${extension}, which reaches no engine and mocks nothing. See https://github.com/ShivaeDev/platform/tree/main/packages/quality#story-tests.`;
}

export const storySpecs = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const graph = yield* importGraph(inputs);
		const exempt = yield* storyPrerequisites(inputs, graph.packages);
		const { origin, trees } = yield* storyProgram(inputs);
		const unit = yield* unitTests(graph, inputs);
		return inputs.sources.flatMap((file) => {
			const name = testName(file.path);
			if (name?.modifiers.includes("unit") === true) {
				return unit(file.path);
			}
			const owner = packageOf(graph.packages, file.path);
			const tree = trees.get(file.path);
			if (name === undefined || tree === undefined || exempt.has(owner?.directory ?? "")) {
				return [];
			}
			const typecheck = name.modifiers.includes("typecheck");
			const bindings = importBindings(tree);
			const found = nodesWhere(tree, isCallExpression).find((call) =>
				typecheck ? registersWithVitest(call, bindings) : uncoveredRegistration(call, origin),
			);
			return found === undefined ? [] : [{ file: file.path, line: lineOf(tree, found), message: typecheck ? WRAPPED : plainMessage(name) }];
		});
	}),
	description:
		"Every package tests its real engine through its own test-story kit, and a plain test lives only in a .unit file that reaches no engine and mocks nothing. A .typecheck file holds its checks at the top level, without a test around them. The test-story, test and types packages are exempt.",
	id: "tests/story-specs",
});
