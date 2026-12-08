import { join } from "node:path";
import { Effect } from "effect";
import { environmentReads } from "#environmentReads.ts";
import { importGraph } from "#imports/graph.ts";
import { defineRule, type RuleContext } from "#rule.ts";
import { findingAt } from "#rules/stories/syntax.ts";
import { storyProgram } from "#storyProgram.ts";

const MESSAGE =
	"Reads PUBLIC_URL. Yield publicOrigin from @shivaedev/environment/publicOrigin.ts instead: it requires PUBLIC_URL in a deployment and defaults it only in a development or test process.";

const publicUrlFindings = Effect.fn("Boundaries.publicUrlFindings")(function* (inputs: RuleContext<unknown>) {
	const graph = yield* importGraph(inputs);
	const program = storyProgram(inputs, graph);
	const checker = program.getTypeChecker();
	return inputs.sources.flatMap((file) => {
		const source = program.getSourceFile(join(inputs.root, file.path));
		return source === undefined
			? []
			: environmentReads(source, checker, (name) => name === "PUBLIC_URL").map((node) => ({ ...findingAt(source, node, MESSAGE), file: file.path }));
	});
});

export const publicUrl = defineRule({
	check: publicUrlFindings,
	description: "One module reads the application's public origin, so no reading of PUBLIC_URL can default it in a deployment.",
	id: "boundaries/public-url",
	needs: "story-program",
});
