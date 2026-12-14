import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, onTheWeb, phoneParts } from "#test/parts/story.tsx";

for (const system of ["Android", "iOS"] as const) {
	phoneParts.it(`on ${system}, saving a note gives one light tap`, [installed(system)], function* ({ click, saved, taps }) {
		expect(yield* taps()).toStrictEqual([]);

		yield* click("Save note");

		yield* outcomes([
			["saved", () => saved(), "1 saved"],
			["taps", () => taps(), ["LIGHT"]],
		]);
	});
}

phoneParts.it("a note is saved although the phone's haptics do not answer", [installed("Android")], function* ({ click, hapticsBreak, saved, taps }) {
	yield* hapticsBreak();

	yield* click("Save note");

	yield* outcomes([
		["saved", () => saved(), "1 saved"],
		["taps", () => taps(), []],
	]);
});

phoneParts.it("an app without the haptics part saves a note without a tap", [installed("Android", {}, "none")], function* ({ click, saved, taps }) {
	yield* click("Save note");

	yield* outcomes([
		["saved", () => saved(), "1 saved"],
		["taps", () => taps(), []],
	]);
});

phoneParts.it("on the web, the same screen saves a note without a tap", [onTheWeb()], function* ({ click, saved, taps }) {
	yield* click("Save note");

	yield* outcomes([
		["saved", () => saved(), "1 saved"],
		["taps", () => taps(), []],
	]);
});
