import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { homeStory } from "#test/homeStory.ts";

homeStory.it("Enter sends, twice at once sends once, and Shift+Enter and an empty field send nothing", [], function* (page) {
	yield* page.types("Two eggs");
	yield* page.entersKey({ shiftKey: true });
	yield* page.types("  ");
	yield* page.entersKey();
	yield* outcomes([["the server got", page.got, []]]);

	page.serverIsSlow();
	yield* page.types("Two eggs");
	yield* page.entersTwiceAtOnce();

	yield* outcomes([["the server got", page.got, ["Two eggs"]]]);
});

homeStory.it("a refused message says why and stays in its own conversation, also after another one was opened", [], function* (page) {
	page.sentMessage("is refused");
	yield* page.says("Two eggs");
	yield* outcomes([
		["the alert", page.alerts, ["It did not arrive"]],
		["the field", page.field, "Two eggs"],
	]);

	yield* page.goesTo("Ben");
	yield* outcomes([
		["the alert at Ben", page.alerts, []],
		["the field at Ben", page.field, ""],
	]);
	yield* page.goesTo("Dana");
	page.sentMessage("arrives");
	yield* page.sends();
	yield* page.arrives();

	yield* outcomes([
		["the messages", page.messages, ["Two eggs"]],
		["the field", page.field, ""],
	]);
});

homeStory.it("a message whose answer was lost is not there twice when it is sent again, and other words are another message", [], function* (page) {
	page.sentMessage("arrives, the answer is lost");
	yield* page.says("Two eggs");
	yield* page.sends();
	yield* page.says("Three eggs");
	yield* page.presses("Add a photo");
	yield* page.sends();

	yield* outcomes([
		["the server got", page.got, ["Two eggs", "Two eggs", "Three eggs", "Three eggs with 1 photos"]],
		["arrived", page.arrived, ["Two eggs", "Three eggs", "Three eggs"]],
	]);
});

homeStory.it("a message whose answer was lost counts as sent once it shows, now or after a reload", [], function* (page) {
	page.sentMessage("arrives, the answer is lost");
	yield* page.says("Two eggs");
	yield* outcomes([["the alert", page.alerts, ["It did not arrive"]]]);
	yield* page.arrives();
	yield* outcomes([
		["the alert once it shows", page.alerts, []],
		["the field once it shows", page.field, ""],
	]);

	yield* page.says("And toast");
	yield* page.reloads();

	yield* outcomes([
		["the messages", page.messages, ["Two eggs", "And toast"]],
		["the field", page.field, ""],
		["kept in the browser", page.stored, 0],
	]);
});

homeStory.it("a message that shows before its answer frees the field for the next one", [], function* (page) {
	page.serverIsSlow();
	yield* page.says("Two eggs");
	yield* page.answers();
	page.serverIsSlow();
	yield* page.says("And toast");
	yield* page.arrives();
	yield* outcomes([["the field while it is on the way", page.field, "And toast"]]);

	yield* page.answers();

	yield* outcomes([
		["the field", page.field, ""],
		["arrived", page.arrived, ["Two eggs", "And toast"]],
	]);
});

homeStory.it("somebody writes to Ben while the message to Dana is on the way", [], function* (page) {
	page.serverIsSlow();
	yield* page.says("For Dana");
	yield* page.goesTo("Ben");
	yield* outcomes([["the field at Ben", page.field, ""]]);
	yield* page.says("For Ben");
	yield* page.answers();
	yield* page.arrives();

	yield* outcomes([["the messages at Ben", page.messages, ["For Ben"]]]);
	yield* page.goesTo("Dana");
	yield* outcomes([
		["the messages at Dana", page.messages, ["For Dana"]],
		["the field at Dana", page.field, ""],
	]);
});

homeStory.it("a sheet stays open with its words until they went through", [], function* (page) {
	page.sentMessage("is refused");
	yield* page.presses("Tell");
	yield* page.says("Soup and bread");
	yield* outcomes([
		["the field", page.field, "Soup and bread"],
		["the alert", page.alerts, ["It did not arrive"]],
	]);

	page.sentMessage("arrives");
	yield* page.sends();

	yield* outcomes([["the fields left on the page", page.fields, [""]]]);
});

homeStory.it("a photo goes without words, and one that is added while a message is on the way waits for the next", [], function* (page) {
	yield* page.presses("Add a photo");
	page.serverIsSlow();
	yield* page.sends();
	yield* page.presses("Add a photo");
	yield* page.presses("Add a photo");
	yield* page.answers();
	yield* page.says("Lunch");

	yield* outcomes([["the server got", page.got, [" with 1 photos", "Lunch with 2 photos"]]]);
});

homeStory.it("a ready-made message goes while nothing is typed, and one that is refused is still there after a reload", [], function* (page) {
	page.sentMessage("is refused");
	yield* page.presses("And lunch?");
	yield* page.reloads();
	yield* outcomes([["the field", page.field, "And lunch?"]]);

	page.sentMessage("arrives");
	yield* page.sends();
	yield* page.presses("The usual");

	yield* outcomes([
		["arrived", page.arrived, ["And lunch?", "The usual"]],
		["the field", page.field, ""],
	]);
});
