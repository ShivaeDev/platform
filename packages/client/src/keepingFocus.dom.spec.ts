import { expect } from "vitest";
import { opens, uses } from "#test/uses/story.ts";

uses.it("a row that leaves hands the focus to the next one, and the last row to the heading", [opens("/shopping")], function* ({ ada }) {
	yield* ada.pressesByKey("Remove Milk");
	expect(yield* ada.focus()).toBe("Remove Rice");
	yield* ada.pressesByKey("Remove Rice");
	expect(yield* ada.focus()).toBe("Shopping");
});

uses.it("an answered card hands the focus to the next one", [opens("/swipe")], function* ({ ada }) {
	yield* ada.pressesByKey("no");
	expect(yield* ada.focus()).toBe("no");
	yield* ada.pressesByKey("no");
	yield* ada.pressesByKey("no");
	expect(yield* ada.focus()).toBe("You have seen them all.");
});

uses.it("words that take the place of a button get its focus", [opens("/catalog")], function* ({ ada }) {
	yield* ada.types("Search movies and series", "ali");
	yield* ada.waits("300 millis");
	yield* ada.pressesByKey("Add: Alien");
	expect(yield* ada.focus()).toBe("Added.");
});

uses.it("the first new row gets the focus where the button has gone", [opens("/body")], function* ({ ada }) {
	yield* ada.pressesByKey("Show all 6");
	expect(yield* ada.focus()).toBe("2026-12-05");
});
