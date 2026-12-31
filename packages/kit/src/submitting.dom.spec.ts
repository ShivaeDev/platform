import { expect } from "vitest";
import { submitStory } from "#test/submitStory.ts";

submitStory.it("a button that sends its form runs its command, and the page is not loaded again", [], function* (page) {
	yield* page.presses("Import");
	yield* page.presses("Send");
	expect([page.isLoadedAgain(), page.told()]).toStrictEqual([false, ""]);
	yield* page.types("Number", "42");
	yield* page.presses("Import");
	yield* page.presses("Send");
	expect([page.isLoadedAgain(), page.told()]).toStrictEqual([false, "imported 42, sent"]);
});

submitStory.it("what a command of your own could not do stands beside its button until the next press", [], function* (page) {
	yield* page.types("Number", "13");
	yield* page.presses("Import");
	expect(page.alerts()).toStrictEqual(["There is no 13"]);
	yield* page.types("Number", "14");
	yield* page.presses("Import");
	expect([page.alerts(), page.told()]).toStrictEqual([[], "imported 14"]);
});
