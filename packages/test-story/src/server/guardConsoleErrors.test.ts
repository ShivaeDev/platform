import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { domEnvironment } from "#test/domEnvironment.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it("a story fails with the reason when its page logs an error or something keeps console.error", [], function* ({ message, run }) {
	yield* run("consoleGuardStories", domEnvironment);

	yield* outcomes(
		(
			[
				["an error that the page logs", "The story logged one console error; the first:\nThe page lost its news"],
				["console.error left replaced", "Something still replaced console.error when the story ended."],
			] as const
		).map(([name, reason]) => [name, () => message(`Console Error Guard Story: ${name}`), expect.stringContaining(reason)] as const),
	);
});
