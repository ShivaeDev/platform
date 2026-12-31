import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { agentStory } from "#test/agentStory.ts";
import { homeStory } from "#test/homeStory.ts";

agentStory.it("a screen reader hears what the agent does, and then the answer once and whole", [], function* (page) {
	yield* page.says("What did I plan?");
	yield* outcomes([["before a word", page.hears, ["Ada is thinking…"]]]);
	yield* page.writes("1", "You ", "planned ");
	yield* outcomes([["while she writes", page.hears, ["Ada is writing…"]]]);

	yield* page.writes("1", "a trip.\n\n- Tent\n- Map");
	yield* page.ends();

	yield* outcomes([
		["the answer", page.hears, ["Ada: You planned a trip. Tent. Map."]],
		["who said what", page.speakers, ["You: ", "Ada: "]],
	]);
});

agentStory.it("a screen reader hears which tool runs, and that the person stopped the answer", [], function* (page) {
	yield* page.says("Walk far");
	yield* page.calls("a", "walk", { steps: 500 });
	yield* page.ends();
	yield* outcomes([["while it walks", page.hears, ["Ada is using Walk…"]]]);

	yield* page.presses("Stop");

	yield* outcomes([["then", page.hears, ["Stopped"]]]);
});

agentStory.it("nobody reads out the half of an answer that broke off, and the next answer is read alone", [], function* (page) {
	yield* page.says("What did I plan?");
	yield* page.writes("1", "You");
	yield* page.breaksOff();
	yield* outcomes([["when it broke off", page.hears, []]]);

	yield* page.says("And today?");
	yield* page.writes("2", "Nothing");
	yield* page.ends();

	yield* outcomes([["the next answer", page.hears, ["Ada: Nothing."]]]);
});

agentStory.it("a person with a keyboard who presses a button that goes away with its press stands in the field", [], function* (page) {
	yield* page.says("Walk far");
	yield* page.calls("a", "walk", { steps: 500 });
	yield* page.ends();
	yield* page.pressesByKey("Stop Walk");
	yield* outcomes([["after the stop of a tool", page.focused, "Write to Ada"]]);

	yield* page.breaksOff();
	yield* page.pressesByKey("Try again");

	yield* outcomes([["after another try", page.focused, "Write to Ada"]]);
});

homeStory.it("a screen reader hears that a message went, and each message of the other person once", [], function* (page) {
	yield* page.says("Good morning");
	yield* page.arrives();
	yield* outcomes([["after a message", page.hears, ["Sent"]]]);
	yield* page.writes("Dana", "Did you sleep?");
	yield* outcomes([["after the answer", page.hears, ["Dana: Did you sleep?"]]]);

	yield* page.goesTo("Ben");
	yield* page.goesTo("Dana");

	yield* outcomes([["back at Dana", page.hears, []]]);
});
