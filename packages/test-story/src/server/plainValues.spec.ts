import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { PLAIN_VALUE_STORIES } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

const HELP = expect.stringContaining("help: drop the `yield*`. A screen readout such as `value`, `text` or `table` returns its value at once;");

storyRunner.it(
	"a story that yields the text of a page or the options of a field instead of an Effect is told to drop the `yield*`",
	[],
	function* ({ failedAt, message, run }) {
		yield* run("plainValueStories");

		yield* outcomes([
			[
				"text",
				() => message("Notes Page Story: yields the text of the page"),
				expect.stringMatching(/^The story used `yield\*` on "B", which is a value/u),
			],
			["the help for text", () => message("Notes Page Story: yields the text of the page"), HELP],
			["options", () => message("Notes Page Story: yields what a field offers"), expect.stringMatching(/^yield\* .* is not iterable/u)],
			["the help for options", () => message("Notes Page Story: yields what a field offers"), HELP],
			["the line of the options", () => failedAt("Notes Page Story: yields what a field offers"), `at ${PLAIN_VALUE_STORIES}:25:17`],
		]);
	},
);
