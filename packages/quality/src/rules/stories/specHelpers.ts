import { Effect } from "effect";
import { isFunctionDeclaration, isVariableDeclaration, type Node, type SourceFile as Tree } from "typescript/ast";
import { testName } from "#naming/testName.ts";
import { pureHelper } from "#pureHelper.ts";
import { defineRule, type Finding } from "#rule.ts";
import { fixtureWrites } from "#rules/stories/fixtureWrites.ts";
import { pageReads } from "#rules/stories/pageReads.ts";
import { storySources } from "#rules/stories/sources.ts";
import { syntaxFindings } from "#rules/stories/syntax.ts";
import { topLevelHelpers } from "#rules/stories/topLevelHelpers.ts";
import { storyProgram } from "#storyProgram.ts";

const HELPER =
	"Declares a setup or action helper in a spec. Move the action into the story kit's verbs or the setup into its traits in test-support/. A helper may stay when it only reads, such as store.getState().orders or screen.getByRole(name), or only builds a value out of its arguments.";
const WRITE = "Writes a fixture file in a test. Name what the file stands for as a trait of the story kit in test-support/, and write it there.";
const PAGE =
	"Reaches past the story kit into the page. Read it with a readout: text(target) for its words, gone(target) for what is not there, or one that the kit in test-support/ names for what the person sees. An act, such as setting the focus, is a verb of the kit.";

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
		const { checker, trees } = yield* storyProgram(inputs);
		return [
			...(yield* syntaxFindings(stories, actingHelpers, HELPER)),
			...stories.flatMap(({ path }) => pageReads(trees.get(path), checker).map((line): Finding => ({ file: path, line, message: PAGE }))),
			...(yield* syntaxFindings(tests, fixtureWrites, WRITE)),
		];
	}),
	description:
		"Specs state expectations and may keep pure matchers and pure readers; story-kit traits and verbs in test-support own setup, actions, fixture files and what the page shows.",
	id: "tests/spec-helpers",
});
