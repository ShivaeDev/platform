import { expect } from "vitest";
import { domEnvironment } from "#test/domEnvironment.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it("a timed-out find fails only its own story and the next story renders normally", [], function* ({ run, outcome, results }) {
	yield* run("findTimeoutStories", domEnvironment);

	expect(yield* outcome("Screen Waits Story: a missing button times out")).toContain('The screen has 0 matches for button named "Missing".');
	expect(yield* results()).toStrictEqual([
		"Screen Waits Story: a missing button times out []: failed",
		"Screen Waits Story: the next story renders and responds to a click []: passed",
	]);
});
