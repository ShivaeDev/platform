import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { opens, uses } from "#test/uses/story.ts";

for (const [which, what] of [
	["week", "whose days are a list"],
	["outcome", "whose answer the view words itself"],
] as const) {
	uses.it(`what a coach typed about Cleo does not stand under Dan's name, in a part ${what}`, [opens(`/attempts/${which}`)], function* ({ ada }) {
		yield* ada.types("Words", "Cleo sleeps badly");
		yield* ada.presses("Dan");
		yield* outcomes([
			["whose", () => ada.finds("cleo ", "dan "), ["dan "]],
			["the field", () => ada.valueOf("Words"), ""],
		]);
	});
}

uses.it("what a coach typed stays when she opens more about the same client", [opens("/attempts/more")], function* ({ ada }) {
	yield* ada.types("Words", "Cleo sleeps badly");
	yield* ada.presses("More");
	yield* outcomes([
		["on the screen", () => ada.finds("cleo more"), ["cleo more"]],
		["the field", () => ada.valueOf("Words"), "Cleo sleeps badly"],
	]);
});

uses.it("two different parts about one client stand side by side", [opens("/attempts/neighbours")], function* ({ ada }) {
	expect(yield* ada.finds("cleo has 1 sets", "first 2026-11-30")).toStrictEqual(["cleo has 1 sets", "first 2026-11-30"]);
	yield* ada.presses("Dan");
	expect(yield* ada.finds("dan has 1 sets", "first 2026-10-31")).toStrictEqual(["dan has 1 sets", "first 2026-10-31"]);
});

uses.it("what she typed is there after back, also on a page with a long list", [opens("/attempts/rows")], function* ({ ada }) {
	yield* ada.types("Page words", "half a thought");
	yield* ada.follows("Elsewhere");
	yield* ada.goesBack();
	expect(yield* ada.valueOf("Page words")).toBe("half a thought");
});

uses.it("the next person finds nothing that Ada typed, after back", [opens("/attempts/rows")], function* ({ ada }) {
	yield* ada.types("Page words", "half a thought");
	yield* ada.follows("Elsewhere");
	yield* ada.becomes("Bob");
	yield* ada.goesBack();
	yield* outcomes([
		["the field", () => ada.valueOf("Page words"), ""],
		["in the browser's history", () => ada.keepsInHistory(), expect.not.stringContaining("half a thought")],
	]);
});
