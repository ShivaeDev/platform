import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { LIFECYCLE_STORIES, report, rerun } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"a kit that fails while it creates or closes its engine keeps the story's failure and says what failed",
	[],
	function* ({ message, outcome, run, shownEngine }) {
		yield* run("lifecycleFailureStories");

		yield* outcomes([
			[
				"creation throws",
				() => outcome("Unavailable Mill Story: creation throws"),
				report(
					"the mill is closed",
					"",
					"the unavailable mill story kit failed during create",
					"help: create builds the engine before traits and the story run. Fix the create hook in the unavailable mill story kit or",
					"      the resources it needs. If window is not defined, name the test file *.dom.spec.ts.",
					"",
					rerun("Unavailable Mill Story: creation throws", LIFECYCLE_STORIES),
				),
			],
			["creation fails", () => message("Unavailable Mill Story: creation fails"), "the mill is closed"],
			["creation dies", () => message("Unavailable Mill Story: creation dies"), expect.stringContaining("the mill is closed")],
			["cleanup fails", () => message("Closing Mill Story: cleanup fails"), "the mill could not close"],
			[
				"the engine after cleanup",
				() => shownEngine("Closing Mill Story: cleanup fails"),
				'The closing mill when the test failed: {"closed":true,"inventory":"grain","sacks":2}',
			],
			["the body and cleanup fail", () => message("Closing Mill Story: the body and cleanup fail"), "the story failed"],
			[
				"the engine when the body failed",
				() => shownEngine("Closing Mill Story: the body and cleanup fail"),
				'The closing mill when the test failed: {"closed":false,"inventory":"grain","sacks":3}',
			],
		]);
	},
);
