import { Effect } from "effect";
import { type CallExpression, isArrayLiteralExpression, isCallExpression, isFunctionLike } from "typescript/ast";
import { lineOf } from "#compiler/nodes.ts";
import { askSymbols } from "#compiler/symbols.ts";
import { importGraph } from "#imports/graph.ts";
import { packageOf } from "#imports/workspace.ts";
import { suggestedName } from "#naming/suggestedName.ts";
import { type TestName, testName } from "#naming/testName.ts";
import { defineRule, type Finding } from "#rule.ts";
import { engineEscapes } from "#rules/stories/engineEscapes.ts";
import { importBindings } from "#rules/stories/importBindings.ts";
import { storyPrerequisites } from "#rules/stories/prerequisites.ts";
import { mayNameService } from "#rules/stories/readsService.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";
import { storyProgram } from "#storyProgram.ts";

// A story that gives its kit nothing and takes nothing from it: `orders.it("adds", [], () => {})`
function ignoresKit({ arguments: [, traits, body] }: CallExpression): boolean {
	return (
		traits !== undefined
		&& isArrayLiteralExpression(traits)
		&& traits.elements.length === 0
		&& body !== undefined
		&& isFunctionLike(body)
		&& body.parameters.length === 0
	);
}

// A component needs the DOM, which a unit test refuses.
function repair(name: TestName): string {
	return name.extension.endsWith("x") || name.modifiers.includes("dom")
		? "Give the kit a verb that renders the component and a trait for the state it shows; use both in the story."
		: `Drive the engine through one of the kit's verbs or traits. If the code under test is pure, move the test to ${suggestedName(name, "unit")}, which reaches no engine and mocks nothing.`;
}

export const storyEngine = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const graph = yield* importGraph(inputs);
		const exempt = storyPrerequisites(graph.packages);
		const program = yield* storyProgram(inputs);
		const { checker, origin, trees } = program;
		const specs = inputs.sources.flatMap((file) => {
			const name = testName(file.path);
			const owner = packageOf(graph.packages, file.path);
			const tree = trees.get(file.path);
			if (name === undefined || tree === undefined || name.modifiers.includes("unit") || exempt.has(owner?.directory ?? "")) {
				return [];
			}
			return [{ file, name, stories: nodesWhere(tree, isCallExpression).filter((call) => origin(call.expression) === "story"), tree }];
		});
		askSymbols(
			program,
			specs.flatMap(({ stories }) => stories.flatMap((story) => nodesWhere(story, mayNameService))),
		);
		return specs.flatMap(({ file, name, stories, tree }) =>
			stories.flatMap((story): readonly Finding[] => {
				const body = story.arguments[2];
				const checked = body === undefined ? { drivesSubject: false, escapes: [] } : engineEscapes(body, checker, importBindings(tree), file.path);
				if (checked.escapes.length > 0) {
					return checked.escapes.map(({ node, reason }) => ({
						file: file.path,
						line: lineOf(tree, node),
						message: `${reason} in a spec body. Move engine access and wiring into the story kit's verbs or traits in test-support/. Keep expectations in the spec. Constructor tests may call the constructor in their colocated module; native SQL transaction blocks may wrap kit verbs. See https://github.com/ShivaeDev/platform/tree/main/packages/test-story#readme.`,
					}));
				}
				if (checked.drivesSubject || !ignoresKit(story)) {
					return [];
				}
				return [
					{
						file: file.path,
						line: lineOf(tree, story),
						message: `Declares a story without traits whose body never references its verbs, its story or its test context. ${repair(name)} See https://github.com/ShivaeDev/platform/tree/main/packages/test-story#readme.`,
					},
				];
			}),
		);
	}),
	description:
		"Story bodies use their kit instead of raw services, story.engine or production wiring; constructor subjects and native transaction blocks remain explicit.",
	id: "tests/story-engine",
});
