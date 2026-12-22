import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, phoneParts } from "#test/parts/story.tsx";

phoneParts.it(
	"saving a note gives one light tap, and a note is saved although the phone's haptics do not answer",
	[installed("iOS")],
	function* ({ click, hapticsBreak, saved, taps }) {
		yield* click("Save note");
		yield* hapticsBreak();
		yield* click("Save note");

		yield* outcomes([
			["saved", () => saved(), "2 saved"],
			["taps", () => taps(), ["LIGHT"]],
		]);
	},
);
