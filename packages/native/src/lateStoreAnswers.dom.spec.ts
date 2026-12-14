import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, phoneParts } from "#test/parts/story.tsx";

const NEWER = { newerVersion: true } as const;

phoneParts.it(
	"a download that finishes before Play's earlier answer arrives stays ready",
	[installed("Android", NEWER)],
	function* ({ click, downloadFinishes, offer, personAccepts, resumes, storeAnswersLate, storeHoldsNextAnswer }) {
		yield* click("Update");
		yield* personAccepts();
		yield* storeHoldsNextAnswer();
		yield* resumes();
		yield* downloadFinishes();

		yield* storeAnswersLate();

		expect(yield* offer()).toBe("The new version is ready");
	},
);

phoneParts.it(
	"Play's dialog that is declined after the app stopped offers nothing",
	[installed("Android", NEWER)],
	function* ({ appStops, click, offer, personDeclines }) {
		yield* click("Update");
		yield* appStops();

		yield* personDeclines();

		expect(yield* offer()).toBeUndefined();
	},
);

phoneParts.it(
	"a store that does not answer one question for ten seconds is asked again when the person comes back",
	[installed("Android")],
	function* ({ offer, resumes, storeHoldsNextAnswer, storePublishes, tenSecondsPass }) {
		yield* storeHoldsNextAnswer();
		yield* resumes();
		yield* tenSecondsPass();
		yield* storePublishes();

		yield* resumes();

		expect(yield* offer()).toBe("A new version is out");
	},
);

for (const [system, button, text] of [
	["Android", "Update", "A new version is out"],
	["iOS", "Open the store", "A new version is in the store"],
] as const) {
	phoneParts.it(
		`on ${system}, a tap that the store does not answer for ten seconds says so and the update stays offered`,
		[installed(system, NEWER)],
		function* ({ click, offer, problem, storeHoldsNextAnswer, tenSecondsPass }) {
			yield* storeHoldsNextAnswer();
			yield* click(button);

			yield* tenSecondsPass();

			yield* outcomes([
				["offer", () => offer(), text],
				["problem", () => problem(), "That did not work"],
			]);
		},
	);
}
