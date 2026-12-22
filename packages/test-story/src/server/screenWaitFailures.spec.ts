import { expect } from "vitest";
import { domEnvironment } from "#test/domEnvironment.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"a wait that times out prints what it waited for and the screen, and the next story renders normally",
	[],
	function* ({ outcome, results, run }) {
		yield* run("screenWaitStories", domEnvironment);

		for (const [name, failure, narration] of [
			["names a button that never appears", 'The screen has 0 matches for button named "Missing".', 'find button named "Missing"'],
			["names a removal that never happens", "The screen did not lose .notice within 30ms.", "wait for .notice to disappear"],
			["names text that never appears", 'The screen has 0 matches for text "Missing message".', 'find text "Missing message"'],
			[
				"names a redirect that never happens",
				'The screen did not navigate to "https://identity.test/authorize" within 30ms.',
				'wait for navigation to "https://identity.test/authorize"',
			],
		] as const) {
			const report = yield* outcome(`Screen Waits Story: ${name}`);
			expect(report).toContain(failure);
			expect(report).toContain(narration);
			expect(report).toContain("The screen waits when the test failed:");
			expect(report).toContain("Working");
		}
		expect((yield* results()).at(-1)).toBe("Screen Waits Story: renders the next story normally: passed");
	},
);
