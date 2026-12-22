import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { storyRunner } from "#test/storyRunner.ts";

const UNKNOWN = "The scoped registry when the test failed is unknown: its inspect hook threw inventory is closed";

storyRunner.it("a failed story reads its engine before the engine's Scope closes", [], function* ({ message, run, shownEngine }) {
	yield* run("scopedStories");

	yield* outcomes([
		["in the body", () => shownEngine("Scoped Registry Story: fails in the body"), 'The scoped registry when the test failed: {"count":42}'],
		["in a trait", () => shownEngine("Scoped Registry Story: fails in a trait"), 'The scoped registry when the test failed: {"count":7}'],
		["in an after hook", () => shownEngine("Scoped Registry Story: fails in an after hook"), 'The scoped registry when the test failed: {"count":9}'],
		["the inspect hook fails", () => shownEngine("Scoped Registry Story: inspection fails"), UNKNOWN],
		["the inspect hook dies", () => shownEngine("Scoped Registry Story: inspection dies"), UNKNOWN],
		["the story's own failure", () => message("Scoped Registry Story: inspection dies"), expect.stringMatching(/^the story failed$/u)],
	]);
});
