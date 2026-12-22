import { type CallExpression, type Expression, isCallExpression } from "@typescript/native/ast";
import { Effect } from "effect";
import { isTestCode } from "#naming/testName.ts";
import { defineRule } from "#rule.ts";
import type { Origin } from "#rules/stories/collectionOrigins.ts";
import { retryOption } from "#rules/stories/retryOption.ts";
import { storyProgram } from "#storyProgram.ts";
import { memberName, nodesWhere } from "#ts7/rules/stories/syntax.ts";

const BUILDERS = new Set(["each", "for", "extend", "runIf", "skipIf", "layer"]);
const MESSAGE =
	"Declares a test or suite retry. Remove the retry option: retries are global only and recorded by vitest-rerun, so flakes stay visible.";

function optionsOf(call: CallExpression, origin: Origin): readonly Expression[] {
	if (origin === "story") {
		return call.arguments.slice(3, 4);
	}
	return origin === "plain" || origin === "suite" ? call.arguments.slice(1, 3) : [];
}

export const globalRetries = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const { checker, origin, trees } = yield* storyProgram(inputs);
			const retry = retryOption(checker);
			return inputs.sources
				.filter(({ path }) => isTestCode(path))
				.flatMap((file) => {
					const source = trees.get(file.path);
					if (source === undefined) {
						return [];
					}
					const findings = nodesWhere(source, (node) => {
						if (!isCallExpression(node) || BUILDERS.has(memberName(node.expression) ?? "")) {
							return false;
						}
						return optionsOf(node, origin(node.expression)).some((argument) => retry(argument));
					});
					return findings.map((node) => ({
						file: file.path,
						line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
						message: MESSAGE,
					}));
				});
		}),
	description: "Test, suite and story retries are global only and recorded by vitest-rerun; registrations declare no retry option.",
	id: "tests/global-retries",
});
