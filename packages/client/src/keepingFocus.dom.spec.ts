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

uses.it("Dismiss hands the focus to the next notice, and the last one gives it back", [opens("/attempts/stars")], function* ({ ada }) {
	yield* ada.pressesByKey("2 stars");
	yield* ada.pressesByKey("3 stars");
	yield* ada.pressesByKey("Dismiss");
	expect(yield* ada.focus()).toContain("Rated 3");
	yield* ada.pressesByKey("Dismiss");
	expect(yield* ada.focus()).toBe("3 stars");
});

uses.it("an Undo that worked gives the focus back to what she used before", [opens("/attempts/stars")], function* ({ ada }) {
	yield* ada.pressesByKey("3 stars");
	yield* ada.pressesByKey("Undo 3");
	expect(yield* ada.focus()).toBe("3 stars");
});

uses.it("a press leads to the field that it opens", [opens("/tonight")], function* ({ ada }) {
	yield* ada.driver.atComputer();
	yield* ada.looks();
	yield* ada.pressesByKey("Invite somebody");
	expect(document.activeElement).toBe(document.querySelector("input"));
});
