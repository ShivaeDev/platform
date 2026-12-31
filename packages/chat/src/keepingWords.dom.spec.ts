import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { homeStory } from "#test/homeStory.ts";

homeStory.it("what is typed is still there after a reload, and gone for everybody once the person signs out", [], function* (page) {
	yield* page.types("I feel sick");
	yield* page.reloads();
	yield* outcomes([["after a reload", page.field, "I feel sick"]]);

	yield* page.signsOutAndIn();

	yield* outcomes([
		["after the sign-out", page.field, ""],
		["kept in the browser", page.stored, 0],
	]);
});

homeStory.it("two fields on one page keep their own words", [], function* (page) {
	yield* page.goesTo("Lines");
	yield* page.types("Hello Dana");
	yield* page.reloads();
	yield* page.goesTo("Lines");

	yield* outcomes([["the fields", page.fields, ["Hello Dana", ""]]]);
});

homeStory.it("a reload while a message is on the way keeps its words, and sending them again does not say them twice", [], function* (page) {
	page.serverIsSlow();
	yield* page.says("Two eggs");
	yield* page.reloads();
	yield* outcomes([["the field", page.field, "Two eggs"]]);

	yield* page.answers();
	yield* page.sends();
	yield* page.arrives();

	yield* outcomes([
		["the messages", page.messages, ["Two eggs"]],
		["the field", page.field, ""],
	]);
});

homeStory.it("whoever leaves while a message is on the way finds its words again if it was refused", [], function* (page) {
	page.serverIsSlow();
	page.sentMessage("is refused");
	yield* page.says("Two eggs");
	yield* page.goesTo("Lines");
	yield* page.answers();
	yield* page.goesBack();

	yield* outcomes([["the field", page.field, "Two eggs"]]);
});

homeStory.it("whoever leaves while a message is on the way and goes back can write the next one", [], function* (page) {
	page.serverIsSlow();
	yield* page.says("Two eggs");
	yield* page.goesTo("Lines");
	yield* page.answers();
	yield* page.goesBack();
	yield* page.says("And toast");

	yield* outcomes([["arrived", page.arrived, ["Two eggs", "And toast"]]]);
});

homeStory.it("whoever types on while a message is on the way keeps only what came after it, wherever they went meanwhile", [], function* (page) {
	page.serverIsSlow();
	yield* page.says("Two eggs");
	yield* page.types("Two eggs and toast");
	yield* page.answers();
	yield* outcomes([["on the same page", page.field, "and toast"]]);

	page.serverIsSlow();
	yield* page.sends();
	yield* page.types("and toast with jam");
	yield* page.reloads();
	yield* page.answers();
	yield* page.arrives();

	yield* outcomes([
		["after a reload", page.field, "with jam"],
		["the messages", page.messages, ["Two eggs", "and toast"]],
	]);
});

homeStory.it("words from outside join what is typed, also while a message is on the way, and put the person there", [], function* (page) {
	page.serverIsSlow();
	yield* page.says("Two eggs");
	yield* page.presses("Speak");
	yield* page.answers();
	yield* outcomes([
		["the field", page.field, "and tea"],
		["the focus", page.focused, "Write to Dana"],
	]);

	yield* page.goesTo("Ben");
	yield* page.types("Soup and");
	yield* page.reloads();
	yield* page.presses("Share");
	yield* page.goesTo("Ben");

	yield* outcomes([["the field at Ben", page.field, "Soup and a recipe from another app"]]);
});

homeStory.it("whenever somebody types on, leaves, comes back or reloads, each word arrives once or is still in its field", [], function* (page) {
	const { kept, written } = yield* page.isRestless(500);

	expect(kept).toStrictEqual(written);
});
