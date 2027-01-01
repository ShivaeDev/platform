import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { calls, says } from "#test/agent/servedAda.ts";
import { agentStory } from "#test/agentStory.ts";

agentStory.it("an answer appears word by word, and goes on while the person is on another page", [], function* (page) {
	yield* page.says("What did I plan?");
	yield* page.writes("1", "You ", "planned");
	yield* outcomes([["while she writes", page.messages, ["What did I plan?", "You planned"]]]);

	yield* page.presses("Turn the page");
	yield* page.writes("1", " a trip");
	yield* page.ends();
	yield* page.presses("Turn the page");

	yield* outcomes([["back on the page", page.messages, ["What did I plan?", "You planned a trip"]]]);
});

agentStory.it("a stopped answer keeps what was said, and goes along with the next question", [], function* (page) {
	yield* page.says("Tell me everything");
	yield* page.writes("1", "First");
	yield* page.half("a", "findNotes", '{"abo');

	yield* page.presses("Stop");
	yield* page.says("Only the end");

	yield* outcomes([
		["answers hung up", page.hungUp, [1]],
		["the page", page.messages, ["Tell me everything", "First", "Only the end"]],
		[
			"what Ada was asked",
			() => page.asked().at(-1),
			[
				["user", "Tell me everything"],
				["assistant", "First"],
				["user", "Only the end"],
			],
		],
	]);
});

agentStory.it("an answer that breaks off says so, and Try again asks the same without the half answer", [], function* (page) {
	yield* page.says("What did I plan?");
	yield* page.writes("1", "You");
	yield* page.breaksOff();
	yield* outcomes([["the alert", page.alerts, ["The answer did not arrive. Check your connection and try again.Try again"]]]);

	yield* page.presses("Try again");
	yield* page.writes("2", "A trip");
	yield* page.ends();

	yield* outcomes([
		["the alert", page.alerts, []],
		["the page", page.messages, ["What did I plan?", "A trip"]],
		["what Ada was asked", () => page.asked().at(-1), [["user", "What did I plan?"]]],
		["what goes along", () => page.along().at(-1), { mood: "calm", since: "1970-01-01T00:00:00.000Z" }],
	]);
});

agentStory.it("a new conversation is empty, and what the old one still says does not reach it", [], function* (page) {
	yield* page.says("Walk far");
	yield* page.calls("a", "walk", { steps: 5000 });
	yield* page.ends();

	yield* page.presses("New conversation");
	yield* outcomes([["the page", page.text, expect.stringContaining("Ask Ada")]]);
	yield* page.says("What did I plan?");
	yield* page.writes("1", "A trip");

	yield* outcomes([
		["the page", page.messages, ["What did I plan?", "A trip"]],
		["Ada", () => page.text("output"), "Ada works"],
	]);
});

agentStory.it("an answer without a word says so, and can be asked for again", [agentStory.modelSays([], says("A trip"))], function* (page) {
	yield* page.presses("What did I plan?");
	yield* outcomes([["the alert", page.alerts, ["There was no answer. Try again.Try again"]]]);

	yield* page.presses("Try again");

	yield* outcomes([["the page", page.messages, ["What did I plan?", "A trip"]]]);
});

const SIGNED_OUT = JSON.stringify({ _tag: "Unauthorized", message: "You are signed out. Sign in to go on." });

agentStory.it("the app says in its own words why it refuses to answer", [agentStory.refuses(401, SIGNED_OUT)], function* (page) {
	yield* page.says("Hello");

	yield* outcomes([["the alert", page.alerts, ["You are signed out. Sign in to go on.Try again"]]]);
});

agentStory.it("a server that is down is no page of HTML in the conversation", [agentStory.refuses(502, "<h1>Bad gateway</h1>")], function* (page) {
	yield* page.says("Hello");

	yield* outcomes([["the alert", page.alerts, ["The answer could not be written. Try again.Try again"]]]);
});

agentStory.it(
	"a model that asks for the same tool of the page without end is stopped, so it costs no money while nobody looks",
	[agentStory.modelSays(...Array.from({ length: 60 }, () => calls("walk", { steps: 1 })))],
	function* (page) {
		yield* page.says("Walk");
		yield* page.answers();

		yield* outcomes([
			["asked the model", () => page.askedModel().length, 20],
			["Ada", () => page.text("output"), "Ada waits"],
			["the alert", page.alerts, ["The answer broke off. Try again.Try again"]],
		]);
	},
);

agentStory.it("a long thought keeps its connection, and one that says nothing any more is over", [], function* (page) {
	yield* page.says("Think hard");
	for (const _ of ["a", "whole", "minute", "goes", "by"]) {
		yield* page.timePasses("15 seconds");
		yield* page.keepsOpen();
	}
	yield* outcomes([["the alert while she thinks", page.alerts, []]]);

	yield* page.timePasses("2 minutes");

	yield* outcomes([["the alert", page.alerts, ["The answer did not arrive. Check your connection and try again.Try again"]]]);
});

agentStory.it(
	"what goes along with a question is what the page showed when it was asked",
	[agentStory.modelSays(says("Hello."), calls("walk", { steps: 1 }), says("Done."))],
	function* (page) {
		yield* page.says("Hello");
		yield* page.presses("Hurry");
		yield* page.says("Walk");
		yield* page.answers();

		const since = "1970-01-01T00:00:00.000Z";
		yield* outcomes([
			[
				"the server got",
				page.along,
				[
					{ mood: "calm", since },
					{ mood: "in a hurry", since },
					{ mood: "in a hurry", since },
				],
			],
		]);
	},
);

agentStory.it(
	"a model that numbers its texts and calls from 0 again keeps its answers apart",
	[agentStory.modelSays(calls("walk", { steps: 3 }), says("Three."), calls("walk", { steps: 5 }), says("Five."))],
	function* (page) {
		yield* page.says("Walk");
		yield* page.answers();
		yield* page.says("Again");
		yield* page.answers();

		yield* outcomes([["the page", page.messages, ["Walk", "Walked 3Turn from hereThree.", "Again", "Walked 5Turn from hereFive."]]]);
	},
);

agentStory.it("whoever signs out leaves nothing to the next person, and their answer ends", [], function* (page) {
	yield* page.says("Am I ill?");
	yield* page.writes("1", "Maybe");
	yield* page.types("My weight is");

	yield* page.signsOutForTheNext();

	yield* outcomes([
		["answers hung up", page.hungUp, [1]],
		["the next person reads", page.messages, []],
		["and finds in the field", page.field, ""],
	]);
});
