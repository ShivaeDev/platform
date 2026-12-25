import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { outcomeCapture } from "#test/outcomeCapture.ts";
import { storyRunner } from "#test/storyRunner.ts";

outcomeCapture.it(
	"tells success, refusal, defect and interruption apart, and a refusal wins over a defect and a defect over an interruption",
	[],
	function* ({ cancel, crash, crashWhileCancelled, failWithDefect, read, refuse }) {
		yield* outcomes([
			["succeeds", () => read({ title: "Native outcomes" }), { title: "Native outcomes" }],
			["fails", () => refuse("the session expired"), "read refused: the session expired"],
			["dies", () => crash("invalid reader state"), "reader crashed: invalid reader state"],
			["is interrupted", () => cancel(), "read cancelled"],
			["fails and dies", () => failWithDefect("the session expired"), "read refused: the session expired"],
			["dies while interrupted", () => crashWhileCancelled("invalid reader state"), "reader crashed: invalid reader state"],
		]);
	},
);

outcomeCapture.it("the custom formatter keeps the error detail of a failure and of a defect", [], function* ({ rejectedQuery }) {
	yield* outcomes([
		["fails", () => rejectedQuery("fails"), "failed with SQLSTATE 42501"],
		["dies", () => rejectedQuery("dies"), "died with SQLSTATE 42501"],
	]);
});

storyRunner.it("a failed expect inside a captured body fails its story, also when nobody reads the outcome", [], function* ({ message, runStory }) {
	yield* runStory("outcomeStories", "Outcome Table Story: a wrong reading inside a captured body");

	expect(yield* message()).toBe("reading: expected 1 to be 10 // Object.is equality");
});
