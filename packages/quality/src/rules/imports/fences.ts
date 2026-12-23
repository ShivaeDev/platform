import { Effect, Schema } from "effect";
import { SetupFailure } from "#failure.ts";
import { crossingsOf } from "#imports/fences/crossings.ts";
import { Declarations } from "#imports/fences/Declarations.ts";
import { discoverFences } from "#imports/fences/discover.ts";
import { policyProblems } from "#imports/fences/policyProblems.ts";
import { importGraph } from "#imports/graph.ts";
import { defineRule } from "#rule.ts";

const FencesOptions = Schema.Struct({
	fences: Declarations.pipe(Schema.withDecodingDefaultKey(Effect.succeed([]))),
});

export const importFences = defineRule({
	check: Effect.fn("Fences.check")(function* ({ options, ...inputs }) {
		const graph = yield* importGraph(inputs);
		const { packages } = graph;
		const fences = [...options.fences, ...(yield* discoverFences(inputs, packages))];
		const crossings = fences.map((fence) => ({ crossed: crossingsOf(packages, fence), name: fence.name }));
		const problems = policyProblems({ crossings, files: inputs.files, packages }, fences);
		if (problems.length > 0) {
			return yield* new SetupFailure({ message: `the fence policy is invalid:\n${problems.map((problem) => `  - ${problem}`).join("\n")}` });
		}
		return crossings.flatMap(({ crossed }) => crossed(graph));
	}),
	description:
		"Imports of shipped code respect the fences the repository declares; a test file ships nowhere, so no fence holds it. Move the code to the side of the fence its imports belong to.",
	id: "imports/fences",
	options: Schema.toStandardSchemaV1(FencesOptions, { parseOptions: { errors: "all", onExcessProperty: "error" } }),
});
