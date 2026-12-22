import { isCallExpression, type Node } from "@typescript/native/ast";
import { Effect } from "effect";
import { outgoing } from "#imports/fences/reach.ts";
import { importGraph } from "#imports/graph.ts";
import { packageOf } from "#imports/workspace.ts";
import { isTestSupport, testName } from "#naming/testName.ts";
import type { RuleInputs } from "#rule.ts";
import { storyPrerequisites } from "#rules/stories/prerequisites.ts";
import { storyProgram } from "#storyProgram.ts";

export const storySources = Effect.fn("Stories.storySources")(function* (inputs: RuleInputs) {
	const graph = yield* importGraph(inputs);
	const packages = graph.packages;
	const { origin, trees } = yield* storyProgram(inputs);
	const exempt = yield* storyPrerequisites(inputs, packages);
	function hasStory(node: Node): boolean {
		return (isCallExpression(node) && origin(node.expression) === "story") || node.forEachChild(hasStory) === true;
	}
	return inputs.sources.filter((file) => {
		const source = testName(file.path) === undefined ? undefined : trees.get(file.path);
		return source !== undefined && !exempt.has(packageOf(packages, file.path)?.directory ?? "") && hasStory(source);
	});
});

export const storyWaitSources = Effect.fn("Stories.storyWaitSources")(function* (inputs: RuleInputs) {
	const stories = yield* storySources(inputs);
	const graph = yield* importGraph(inputs);
	const edges = outgoing(graph.edges.filter((edge) => !edge.type));
	const reached = new Set(stories.map((file) => file.path));
	for (const file of reached) {
		for (const { to } of edges.get(file) ?? []) {
			if (to.kind === "file") {
				reached.add(to.path);
			}
		}
	}
	return inputs.sources.filter((file) => stories.includes(file) || (isTestSupport(file.path) && reached.has(file.path)));
});
