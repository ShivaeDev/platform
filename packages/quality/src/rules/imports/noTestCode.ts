import { Effect } from "effect";
import { importGraph } from "#imports/graph.ts";
import { isTooling } from "#imports/isTooling.ts";
import { packageOf } from "#imports/workspace.ts";
import { isTestCode } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";

export const noTestCode = defineRule({
	check: Effect.fn("Imports.check")(function* (inputs) {
		const graph = yield* importGraph(inputs);
		return graph.edges
			.filter(({ from, to }) => {
				const owner = packageOf(graph.packages, from)?.directory ?? ".";
				return to.kind === "file" && isTestCode(to.path) && !isTestCode(from) && !isTooling(owner, from);
			})
			.map((edge) => ({
				file: edge.from,
				line: edge.line,
				message: `Imports test code through "${edge.specifier}". Move the shared code into a production module and import it from both production and tests.`,
				subject: edge.specifier,
			}));
	}),
	description:
		"Production modules import production code; tests, test support, tooling and configs may import test code. Move shared production code out of test files and test-support/ into a production module.",
	id: "imports/no-test-code",
	registrable: false,
});
