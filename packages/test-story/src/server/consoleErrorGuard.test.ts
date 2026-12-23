import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { domEnvironment } from "#test/domEnvironment.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"a story fails with the reason when its screen logs a warning, throws what nobody expected or keeps console.error",
	[],
	function* ({ message, run }) {
		yield* run("consoleGuardStories", domEnvironment);

		yield* outcomes(
			(
				[
					["an error it was not told to expect", "An error boundary caught an error the story did not expect:\nTypeError: Unexpected screen defect"],
					["a React warning", "The story logged one console error; the first:\nYou provided a `value` prop to a form field"],
					["an expected failure that never happens", "The story expected an error boundary to catch an error, and none did."],
					["console.error left replaced", "Something still replaced console.error when the story ended."],
				] as const
			).map(([name, reason]) => [name, () => message(`Console Error Guard Story: ${name}`), expect.stringContaining(reason)] as const),
		);
	},
);
