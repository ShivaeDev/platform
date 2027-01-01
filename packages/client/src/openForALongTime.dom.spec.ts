import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { opens, uses } from "#test/uses/story.ts";

uses.it("a page that stays open counts down with the clock, also one that opened in the middle of a minute", [], function* ({ ada }) {
	yield* ada.timePasses("90 seconds");
	yield* ada.opens("/tonight");
	yield* outcomes([
		["when she opens it", () => ada.seesBelow("Open"), "Open for 19 more minutes"],
		["when the minute turns", () => Effect.andThen(ada.timePasses("30 seconds"), ada.seesBelow("Open")), "Open for 18 more minutes"],
		["18 minutes later", () => Effect.andThen(ada.timePasses("18 minutes"), ada.seesBelow("The")), "The round is over"],
	]);
});

uses.it("a visitor's page counts down as well", [], function* ({ ada, theDevice }) {
	yield* theDevice.leaves(null);
	yield* ada.opens("/tonight");
	yield* ada.timePasses("3 minutes");
	expect(yield* ada.seesBelow("Open")).toBe("Open for 17 more minutes");
});

uses.it("somebody who comes back to a phone that slept sees the time of then at once", [opens("/tonight")], function* ({ ada, theDevice }) {
	yield* theDevice.sleeps("25 minutes");
	expect(yield* ada.seesBelow("The")).toBe("The round is over");
});

uses.it(
	"a page takes its other shape when somebody sits at a computer, and a press leads to the field that it opens",
	[opens("/tonight")],
	function* ({ ada }) {
		expect(yield* ada.sees()).not.toContain("Invite somebody");
		yield* ada.driver.atComputer();
		yield* ada.looks();
		yield* ada.presses("Invite somebody");
		expect(document.activeElement).toBe(document.querySelector("input"));
	},
);
