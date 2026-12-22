import { type CallExpression, isArrayLiteralExpression, isCallExpression, isIdentifier } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { Effect } from "effect";
import { askSymbols } from "#compiler/symbols.ts";
import { engineEscapes } from "#engineEscapes.ts";
import { importGraph } from "#imports/graph.ts";
import { lineOf } from "#imports/sites.ts";
import { packageOf } from "#imports/workspace.ts";
import { testName } from "#naming/testName.ts";
import { defineRule, type Finding } from "#rule.ts";
import { storyPrerequisites } from "#rules/stories/prerequisites.ts";
import { storyUsesInputs } from "#rules/stories/usesInputs.ts";
import { storyProgram } from "#storyProgram.ts";
import { nodesWhere, unwrapped } from "#ts7/rules/stories/syntax.ts";

function ignoresEngine(call: CallExpression, checker: Checker): boolean {
	const traits = call.arguments[1];
	const given = traits === undefined ? undefined : unwrapped(traits);
	const body = call.arguments[2];
	return (
		given !== undefined
		&& isArrayLiteralExpression(given)
		&& given.elements.length === 0
		&& (body === undefined || storyUsesInputs(body, checker) === false)
	);
}

export const storyEngine = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const graph = yield* importGraph(inputs);
		const exempt = yield* storyPrerequisites(inputs, graph.packages);
		const program = yield* storyProgram(inputs);
		const { checker, origin, trees } = program;
		const specs = inputs.sources.flatMap((file) => {
			const name = testName(file.path);
			const owner = packageOf(graph.packages, file.path);
			const tree = trees.get(file.path);
			if (
				name === undefined
				|| tree === undefined
				|| name.modifiers.some((modifier) => modifier === "unit" || modifier === "typecheck")
				|| exempt.has(owner?.directory ?? "")
			) {
				return [];
			}
			return [{ file, name, stories: nodesWhere(tree, isCallExpression).filter((call) => origin(call.expression) === "story"), tree }];
		});
		askSymbols(
			program,
			specs.flatMap(({ stories, tree }) => (stories.length === 0 ? [] : nodesWhere(tree, isIdentifier))),
		);
		return specs.flatMap(({ file, name, stories, tree }) =>
			stories.flatMap((story): readonly Finding[] => {
				const body = story.arguments[2];
				const checked = body === undefined ? { drivesSubject: false, escapes: [] } : engineEscapes(body, checker, file.path);
				if (checked.escapes.length > 0) {
					return checked.escapes.map(({ node, reason }) => ({
						file: file.path,
						line: lineOf(tree, node),
						message: `${reason} in a spec body. Move engine access and wiring into the story kit's verbs or traits in test-support/. Keep expectations in the spec. Constructor tests may call the constructor in their colocated module; native SQL transaction blocks may wrap kit verbs. See https://github.com/ShivaeDev/platform/tree/main/packages/quality#story-tests.`,
					}));
				}
				if (checked.drivesSubject || !ignoresEngine(story, checker)) {
					return [];
				}
				return [
					{
						file: file.path,
						line: lineOf(tree, story),
						message: `Declares a story without traits whose body never references its verbs, its story or its test context. Drive the engine through one of the kit's verbs or traits. If the code under test is pure, move the test to ${name.stem}.unit.${name.kind}${name.extension}, which reaches no engine and mocks nothing. See https://github.com/ShivaeDev/platform/tree/main/packages/quality#story-tests.`,
					},
				];
			}),
		);
	}),
	description:
		"Story bodies use their kit instead of raw services, story.engine or production wiring; constructor subjects and native transaction blocks remain explicit.",
	id: "tests/story-engine",
});
