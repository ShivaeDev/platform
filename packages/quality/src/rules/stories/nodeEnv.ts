import { join, matchesGlob } from "node:path";
import { Effect, Schema } from "effect";
import { GlobDeclarations, globPatterns, validateGlobs } from "#config/globs.ts";
import { environmentReads } from "#environmentReads.ts";
import { importGraph } from "#imports/graph.ts";
import { defineRule, type RuleContext } from "#rule.ts";
import { matchesAny } from "#rules/stories/matchesAny.ts";
import { findingAt } from "#rules/stories/syntax.ts";
import { storyProgram } from "#storyProgram.ts";

const MESSAGE =
	"Reads NODE_ENV outside its owner. Yield isDevelopment from @shivaedev/environment/deployment.ts instead: it counts only NODE_ENV=development or test as development, so a deployment that leaves NODE_ENV unset or names it staging is treated as a deployment.";

const NodeEnvOptions = Schema.Struct({
	owners: GlobDeclarations,
});

type Options = typeof NodeEnvOptions.Type;

const nodeEnvFindings = Effect.fn("Boundaries.nodeEnvFindings")(function* (inputs: RuleContext<Options>) {
	const owners = globPatterns(inputs.options.owners);
	const graph = yield* importGraph(inputs);
	const program = storyProgram(inputs, graph);
	const checker = program.getTypeChecker();
	return inputs.sources
		.filter((file) => !matchesAny(file.path, owners))
		.flatMap((file) => {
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
	options: Schema.toStandardSchemaV1(NodeEnvOptions, { parseOptions: { errors: "all", onExcessProperty: "error" } }),
	validate: (context) => validateGlobs(context, matchesGlob),
});
