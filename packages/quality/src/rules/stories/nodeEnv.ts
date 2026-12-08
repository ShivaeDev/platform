import { join } from "node:path";
import { Effect } from "effect";
import { environmentReads } from "#environmentReads.ts";
import { importGraph } from "#imports/graph.ts";
import { defineRule, type RuleContext } from "#rule.ts";
import { findingAt } from "#rules/stories/syntax.ts";
import { storyProgram } from "#storyProgram.ts";

const MESSAGE =
	"Reads NODE_ENV. Yield isDeployment from @shivaedev/environment/deployment.ts instead: it counts only NODE_ENV=development or test as development, so a deployment that leaves NODE_ENV unset or names it staging is treated as a deployment.";

const nodeEnvFindings = Effect.fn("Boundaries.nodeEnvFindings")(function* (inputs: RuleContext<unknown>) {
	const graph = yield* importGraph(inputs);
	const program = storyProgram(inputs, graph);
	const checker = program.getTypeChecker();
	return inputs.sources.flatMap((file) => {
		const source = program.getSourceFile(join(inputs.root, file.path));
		return source === undefined
			? []
			: environmentReads(source, checker, (name) => name === "NODE_ENV").map((node) => ({ ...findingAt(source, node, MESSAGE), file: file.path }));
	});
});

export const nodeEnv = defineRule({
	check: nodeEnvFindings,
	description: "One module decides whether a process is a deployment, so no reading of NODE_ENV can fail open.",
	id: "boundaries/node-env",
	needs: "story-program",
});
