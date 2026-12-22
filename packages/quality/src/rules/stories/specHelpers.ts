import { Effect } from "effect";
import { findingAt } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import { pureReader } from "#pureReader.ts";
import { readCall } from "#readCall.ts";
import { defineRule } from "#rule.ts";
import { storySources } from "#rules/stories/sources.ts";
import { topLevelHelpers } from "#rules/stories/topLevelHelpers.ts";

const MESSAGE =
	"Declares a setup or action helper in a spec. Move the action into the story kit's verbs or the setup into its traits in test-support/.";

export const specHelpers = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const compiler = yield* Compiler;
		const trees = yield* compiler.sourceTrees(yield* storySources(inputs));
		const declaring = [...trees].flatMap(([file, tree]) => (topLevelHelpers(tree).length === 0 ? [] : [file]));
		const { compiled, files } = yield* compiler.moduleProgram(declaring, "browser");
		return files.flatMap((file) =>
			topLevelHelpers(file.tree)
				.filter((node) => !pureReader(node, (call) => readCall(call, compiled.checker)))
				.map((node) => findingAt(file, node, MESSAGE)),
		);
	}, Effect.scoped),
	description: "Specs state expectations and may keep pure matchers and readers; story-kit traits and verbs in test-support own setup and actions.",
	id: "tests/spec-helpers",
});
