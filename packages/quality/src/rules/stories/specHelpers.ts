import { Effect } from "effect";
import { isFunctionDeclaration, isVariableDeclaration, type Node, type SourceFile as Tree } from "typescript/ast";
import { testName } from "#naming/testName.ts";
import { pureHelper } from "#pureHelper.ts";
import { defineRule } from "#rule.ts";
import { fixtureWrites } from "#rules/stories/fixtureWrites.ts";
import { storySources } from "#rules/stories/sources.ts";
import { syntaxFindings } from "#rules/stories/syntax.ts";
import { topLevelHelpers } from "#rules/stories/topLevelHelpers.ts";

const HELPER =
	"Declares a setup or action helper in a spec. Move the action into the story kit's verbs or the setup into its traits in test-support/. A helper may stay when it only reads, such as store.getState().orders or screen.getByRole(name), or only builds a value out of its arguments.";
const WRITE = "Writes a fixture file in a test. Name what the file stands for as a trait of the story kit in test-support/, and write it there.";

function actingHelpers(tree: Tree): readonly Node[] {
	const pure = new Set<string>();
	return topLevelHelpers(tree).flatMap((helper): readonly Node[] => {
		const declared = isVariableDeclaration(helper.parent) ? helper.parent : helper;
		if (!pureHelper(helper, pure)) {
			return [declared];
		}
		if (isVariableDeclaration(declared) || isFunctionDeclaration(declared)) {
			pure.add(declared.name?.getText() ?? "");
		}
		return [];
	});
}

export const specHelpers = defineRule({
	check: Effect.fn("Stories.check")(function* (inputs) {
		const tests = inputs.sources.filter(({ path }) => testName(path) !== undefined);
		const stories = yield* storySources(inputs);
		return [...(yield* syntaxFindings(stories, actingHelpers, HELPER)), ...(yield* syntaxFindings(tests, fixtureWrites, WRITE))];
	}),
	description:
		"Specs state expectations and may keep pure matchers and pure readers; story-kit traits and verbs in test-support own setup, actions and fixture files.",
	id: "tests/spec-helpers",
});
