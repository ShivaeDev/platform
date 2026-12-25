import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { joined, notesApp, wrote } from "#test/notes/story.ts";

const tripIsOpen = notesApp.traits(joined("alice", "trip"), wrote("bob", "Tickets", { list: "trip" }));
const OUTAGE = "failed with service unavailable: The notes app is resting. Try again in a minute.";

notesApp.it(
	"while alice's lists are out of reach her page says so, asks again after one, two and four seconds, and shows them by itself once they are back",
	[tripIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.listsFail("cannot be reached");
		yield* alice.opens("my lists");
		yield* alice.waitsOut("1 second", "2 seconds");
		yield* alice.settles();
		yield* outcomes([
			["her screen", () => alice.shown("my lists"), [OUTAGE]],
			["live updates", () => alice.liveUpdates(), "failed"],
			["asked", () => theServer.wasRead(), ["alice's lists in vain", "alice's lists in vain", "alice's lists in vain"]],
		]);

		yield* theServer.readsListsAgain();
		yield* alice.waitsOut("4 seconds");
		yield* alice.untilShows("my lists", "Tickets");
		expect(yield* alice.liveUpdates()).toBe("live");
	},
);

notesApp.it(
	"while alice's lists are out of reach her other notes save as usual, and no save waits for the lists or asks for them again",
	[tripIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.listsFail("cannot be reached");
		yield* alice.opens("my notes", "my lists");
		yield* outcomes([
			["her first note", () => alice.writes("Buy milk"), "done"],
			["her second note", () => alice.writes("Order the cake"), "done"],
			["her notes", () => alice.sees("my notes"), "Buy milk, Order the cake"],
			["her lists", () => alice.sees("my lists"), OUTAGE],
			["the command", () => alice.commandStates(), ["sent", "accepted", "reflected"]],
			[
				"asked for her lists",
				() => Effect.map(theServer.wasRead(), (read) => read.filter((question) => question === "alice's lists in vain").length),
				1,
			],
		]);
	},
);

for (const [impatience, asks] of [
	["comes back", "comesBack"],
	["refreshes", "refreshes"],
] as const) {
	notesApp.it(
		`when alice ${impatience} during an outage her page asks at once, and says that it is out of reach until it has an answer`,
		[tripIsOpen],
		function* ({ alice, theServer }) {
			yield* theServer.listsFail("cannot be reached");
			yield* alice.opens("my lists");
			yield* asks === "comesBack" ? alice.comesBack("online") : alice.refreshes("my lists");
			yield* alice.settles();
			expect(yield* alice.shown("my lists")).toStrictEqual([OUTAGE]);

			yield* theServer.readsListsAgain();
			yield* asks === "comesBack" ? alice.comesBack("online") : alice.refreshes("my lists");
			yield* alice.untilShows("my lists", "Tickets");
		},
	);
}

for (const [fault, says] of [
	["are being moved", "failed with not found: Your lists are being moved"],
	["break the server", "failed with internal server error: The notes app broke."],
] as const) {
	notesApp.it(
		`when alice's lists ${fault} her page says so in the app's words and does not ask again by time or when she comes back, but with her next command`,
		[tripIsOpen],
		function* ({ alice, theServer }) {
			yield* theServer.listsFail(fault);
			yield* alice.opens("my lists");
			yield* alice.waits("1 minute");
			yield* alice.comesBack("online");
			yield* alice.settles();
			yield* outcomes([
				["her screen", () => alice.shown("my lists"), [says]],
				["asked", () => Effect.map(theServer.wasRead(), (read) => read.length), 1],
			]);

			yield* theServer.readsListsAgain();
			yield* alice.tidies();
			yield* alice.untilShows("my lists", "Tickets");
		},
	);
}
