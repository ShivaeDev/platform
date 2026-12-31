import { Effect } from "effect";
import { type CallExpression, isCallExpression } from "typescript/ast";
import { importGraph } from "#imports/graph.ts";
import { lineOf } from "#imports/sites.ts";
import { packageOf } from "#imports/workspace.ts";
import { suggestedName } from "#naming/suggestedName.ts";
import { type TestName, testName } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";
import { type ImportBindings, importBindings } from "#rules/stories/importBindings.ts";
import { storyPrerequisites } from "#rules/stories/prerequisites.ts";
import { rootName } from "#rules/stories/rootName.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";
import { uncoveredRegistration } from "#rules/stories/uncoveredRegistration.ts";
import { unitTests } from "#rules/stories/unitTests.ts";
import { storyProgram } from "#storyProgram.ts";

// A type check may call the test function of a kit, because that function is what it checks.
function registersWithVitest(call: CallExpression, bindings: ImportBindings): boolean {
	const { imported, module } = bindings.get(rootName(call.expression)?.text ?? "") ?? {};
	return module?.endsWith("vitest") === true && (imported === "it" || imported === "test");
}

const WRAPPED =
	"Wraps a type check in a test, which Vitest never runs: the compiler alone checks a .typecheck file. Write the statements at the top level of the file, without it, test or describe.";

function plainMessage(name: TestName): string {
	return `Declares tests without a test-story story kit. Drive the engine through the package's story kit: build it with storyKit from @shivaedev/test-story/server/storyKit.ts in src/test-support, and declare every test through the kit's it. If the code under test is pure, move the test to ${suggestedName(name, "unit")}, which reaches no engine and mocks nothing. See https://github.com/ShivaeDev/platform/tree/main/packages/test-story#readme.`;
}

export const storySpecs = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const graph = yield* importGraph(inputs);
		const exempt = storyPrerequisites(graph.packages);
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
		"Every package tests its real engine through its own test-story kit, and a plain test of pure code lives in a .unit file.\n\nA .unit test calls code with values and reads the result. It may run an Effect that needs no service, and it may import authored content as a module. It reads no file, moves no clock, mocks and spies nothing, and draws no component. A .typecheck file holds its checks at the top level, without a test around them. The test-story, test and types packages are exempt.",
	id: "tests/story-specs",
});
