import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { calls, says } from "#test/agent/servedAda.ts";
import { agentStory } from "#test/agentStory.ts";

agentStory.it("a tool shows what it was asked and then what it found, and the agent still knows it at the next question", [], function* (page) {
	yield* page.says("Look for trips");
	yield* page.calls("a", "findNotes", { about: "trips" });
	yield* outcomes([["while it looks", page.messages, ["Look for trips", "Notes about trips: looking"]]]);

	yield* page.finds("a", '["Packing"]');

	yield* outcomes([["then", page.messages, ["Look for trips", "Notes about trips: Packing"]]]);
	yield* page.writes("1", "One trip.");
	yield* page.ends();
	yield* page.says("When?");
	yield* outcomes([
		[
			"what goes along with the next question",
			() => page.asked().at(-1),
			[
				["user", "Look for trips"],
				["assistant", ""],
				["tool", '["Packing"]'],
				["assistant", "One trip."],
				["user", "When?"],
			],
		],
	]);
});

agentStory.it(
	"in one answer the agent speaks, uses a tool of the server and one of the page, and goes on",
	[agentStory.modelSays([...says("Let me look."), ...calls("findNotes", { about: "trips" })], calls("walk", { steps: 3 }), says("Done."))],
	function* (page) {
		yield* page.says("Go");
		yield* page.answers();

		yield* outcomes([["the page", page.messages, ["Go", "Let me look.Notes about trips: Packing for tripsWalked 3Turn from hereDone."]]]);
	},
);

agentStory.it("somebody stops a tool of the page, and the agent hears that and goes on", [], function* (page) {
	yield* page.says("Walk far");
	yield* page.calls("a", "walk", { steps: 500 });
	yield* page.ends();
	yield* outcomes([["while it walks", page.messages, ["Walk far", "Walked one stepStop"]]]);

	yield* page.presses("Stop Walk");

	yield* outcomes([
		["the page", () => page.messages().at(-1), expect.stringMatching(/^WalkStopped/u)],
		["Ada hears", () => page.asked().at(-1)?.at(-1), ["tool", "The person stopped this."]],
		["Ada", () => page.text("output"), "Ada works"],
	]);
});

agentStory.it(
	"whatever goes wrong with a tool stands on the page in words, and the agent hears it and goes on",
	[
		agentStory.modelSays(
			calls("walk", { steps: -1 }),
			calls("walk", { steps: 13 }),
			calls("walk", { steps: "many" }),
			calls("findNotes", { about: "Bob" }),
			says("Sorry."),
		),
	],
	function* (page) {
		yield* page.says("Go");
		yield* page.answers();

		const said = page.messages().at(-1) ?? "";
		const heard = page.askedModel().at(-1) ?? "";
		yield* outcomes([
			["it refuses", [said.includes("Nobody walks back"), heard.includes("Nobody walks back")], [true, true]],
			[
				"it has a mistake",
				[said.includes("This did not work."), heard.includes("This did not work."), said.includes("Stumbled")],
				[true, true, false],
			],
			["it is asked for nonsense", [said.includes("steps"), heard.includes("many")], [true, true]],
			["the server refuses", [said.includes("These notes are not yours."), said.includes("_tag")], [true, false]],
			["the end", said.endsWith("Sorry."), true],
		]);
	},
);

agentStory.it("a call that its drawing cannot show stands there as it came, and so does the rest of the answer", [], function* (page) {
	yield* page.says("Look");
	yield* page.calls("a", "findNotes", { title: "trips" });
	yield* page.finds("a", "[]");
	yield* page.calls("b", "findNotes", { about: "trips" });
	yield* page.finds("b", '{"oops":1}');
	yield* page.calls("c", "findNotes", { about: "trips" });
	yield* page.finds("c", '[""]');
	yield* page.writes("1", "That is all.");

	const said = page.messages().at(-1) ?? "";
	yield* outcomes([
		["asked for something else", said.includes('"title": "trips"'), true],
		["found something else", said.includes('"oops": 1'), true],
		["the drawing has a mistake", said.split("Find notesDone").length - 1, 3],
		["the end", said.endsWith("That is all."), true],
	]);
});

agentStory.it(
	"a code of digits stays the words it is",
	[agentStory.modelSays(calls("codeOf", { door: "The shed" }), says("Good luck."))],
	function* (page) {
		yield* page.says("Which code?");
		yield* page.presses("Hurry");

		yield* outcomes([["the page", page.messages, ["Which code?", "The shed opens with 4711, says the page in a hurryGood luck."]]]);
	},
);

agentStory.it("a tool asks the person, twice at once, and each question waits for its own answer", [], function* (page) {
	yield* page.says("Publish both");
	yield* page.calls("a", "publish", { title: "Riverbed" });
	yield* page.calls("b", "publish", { title: "Shore" });
	yield* page.ends();

	yield* page.presses("Yes, Shore");
	yield* outcomes([["one answer", page.messages, ["Publish both", "Publish Riverbed?Yes, RiverbedStopPublished Shore"]]]);
	yield* page.presses("Yes, Riverbed");

	yield* outcomes([
		["both answers", page.messages, ["Publish both", "Published RiverbedPublished Shore"]],
		[
			"Ada hears",
			() => page.asked().at(-1)?.slice(-2),
			[
				["tool", "true"],
				["tool", "true"],
			],
		],
	]);
});

agentStory.it("a tool of the page works on after the person left the page", [], function* (page) {
	yield* page.says("Walk");
	yield* page.presses("Turn the page");
	yield* page.calls("a", "walk", { steps: 5 });
	yield* page.ends();

	yield* outcomes([["Ada hears", () => page.asked().at(-1)?.at(-1), ["tool", '{"steps":5}']]]);
});

agentStory.it("a button in a drawing sends a message of its page", [], function* (page) {
	yield* page.says("Walk");
	yield* page.calls("a", "walk", { steps: 5 });
	yield* page.ends();

	yield* page.presses("Turn from here");

	yield* outcomes([["the page", page.text, expect.stringContaining("Another page")]]);
});

agentStory.it("a word draws neither the page nor a finished tool again, so a long answer stays quick on a phone", [], function* (page) {
	yield* page.says("Look for trips");
	yield* page.calls("a", "findNotes", { about: "trips" });
	yield* page.finds("a", '["Packing"]');
	yield* page.writes("1", "First.\n\nThen");
	const before = page.drawn();

	yield* page.writes("1", " we", " go", " on.\n\nLast");

	yield* outcomes([
		["the page", () => page.messages().at(-1), "Notes about trips: PackingFirst.Then we go on.Last"],
		["drawn", page.drawn, before],
	]);
});
