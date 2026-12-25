import { Effect, Fiber } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { isAdmin, joined, notesApp, wrote } from "#test/notes/story.ts";

notesApp.it(
	"each of alice's open views is read again by the changes that concern it and by no other",
	[wrote("alice", "Buy milk"), wrote("bob", "Pack", { list: "trip" }), joined("alice", "trip"), isAdmin("alice")],
	function* ({ alice, bob }) {
		yield* alice.opens("alice's notes", "my notes", "note 1", "the wall", "every note", "my lists", "the trip by SQL");
		const everybodys = ["the wall", "every note"];
		const hers = ["alice's notes", "alice's own notes"];
		const trip = ["alice's lists", "trip by SQL"];

		yield* outcomes([
			["bob writes a note", () => alice.rereadsAfter(bob.writes("Call mum")), everybodys],
			["bob writes on the trip", () => alice.rereadsAfter(bob.writes("Tickets", { list: "trip" })), [...everybodys, ...trip]],
			["bob changes alice's note", () => alice.rereadsAfter(bob.edits(1, "Buy oat milk")), [...hers, "note 1", ...everybodys]],
			["bob changes another", () => alice.rereadsAfter(bob.edits(3, "Call dad")), everybodys],
			["alice writes a note", () => alice.rereadsAfter(alice.writes("Clean up", { day: 2 })), [...hers, ...everybodys]],
			["bob discards the garden list", () => alice.rereadsAfter(bob.discards("garden")), everybodys],
			["bob discards the trip", () => alice.rereadsAfter(bob.discards("trip")), [...everybodys, ...trip]],
			["bob clears day 2", () => alice.rereadsAfter(bob.clears(2)), [...hers, "note 1", ...everybodys, ...trip]],
		]);
	},
);

notesApp.it(
	"alice's notes are in the first thing that the server sends, so they wait for no word from her page",
	[wrote("alice", "Buy milk")],
	function* ({ alice }) {
		yield* alice.acknowledgesNothing();
		yield* alice.opens("my notes");

		expect(yield* alice.sees("my notes")).toBe("Buy milk");
	},
);

notesApp.it(
	"a list alice joins while her page is open is shown and followed, also when it was still empty, and one she left is not",
	[wrote("bob", "Pack", { list: "trip" })],
	function* ({ alice, bob, theServer }) {
		yield* alice.opens("my lists");
		yield* alice.joins("trip");
		yield* bob.writes("Tickets", { list: "trip" });
		yield* alice.joins("garden");
		yield* bob.writes("Tulips", { list: "garden" });
		const joinedBoth = yield* alice.shown("my lists");
		yield* alice.leaves("trip");

		yield* outcomes([
			["her screen", joinedBoth, ["", "Pack", "Pack, Tickets", "Pack, Tickets, Tulips"]],
			["read again for bob's note on the trip", () => alice.rereadsAfter(bob.writes("Sun cream", { list: "trip" })), []],
			["read again for his note in the garden", () => alice.rereadsAfter(bob.writes("Roses", { list: "garden" })), ["alice's lists"]],
			["her screen after she left", () => alice.sees("my lists"), "Tulips, Roses"],
			["warned", () => theServer.warned(), []],
		]);
	},
);

notesApp.it(
	"when alice's lists cannot be read again her page says why, her other view goes on, and a refresh brings the lists back",
	[wrote("alice", "Pack", { list: "trip" }), joined("alice", "trip")],
	function* ({ alice, theServer }) {
		yield* alice.opens("my lists", "my notes");
		yield* theServer.listsFail("are being moved");
		yield* alice.writes("Tickets", { list: "trip" });

		yield* outcomes([
			["her lists", () => alice.shown("my lists"), ["Pack", "failed with not found: Your lists are being moved"]],
			["her notes", () => alice.shown("my notes"), ["Pack", "Pack, Tickets"]],
		]);
		yield* theServer.readsListsAgain();
		yield* alice.refreshes("my lists");
		yield* alice.writes("Sun cream", { list: "trip" });

		yield* outcomes([["her lists", () => alice.sees("my lists"), "Pack, Tickets, Sun cream"]]);
	},
);

notesApp.it(
	"a view alice closes is not read for her again and its trouble is gone with it, while her other view goes on",
	[wrote("alice", "Buy milk")],
	function* ({ alice, bob, theServer }) {
		yield* theServer.listsFail("are being moved");
		yield* alice.opens("my notes", "note 1", "my lists");
		const before = yield* alice.liveUpdates();
		yield* alice.closesView("my lists");
		yield* alice.closesView("note 1");

		yield* outcomes([
			["read again for bob's change", () => alice.rereadsAfter(bob.edits(1, "Buy oat milk")), ["alice's own notes"]],
			["her notes", () => alice.sees("my notes"), "Buy oat milk"],
			["her live updates before and after", () => Effect.map(alice.liveUpdates(), (after) => [before, after]), ["failed", "live"]],
		]);
	},
);

notesApp.it(
	"a note bob saves while alice's page is still reading reaches her, on the first look, on a later one and after her connection was gone",
	[],
	function* ({ alice, bob, theServer }) {
		yield* theServer.holdsAnswers();
		yield* alice.startsOpening("the wall");
		yield* theServer.untilAnswerWaits();
		yield* bob.writes("One");
		yield* theServer.letsAnswersGo();
		yield* alice.untilShows("the wall", "One");

		yield* theServer.holdsAnswers();
		yield* bob.writes("Two");
		yield* theServer.untilAnswerWaits();
		yield* bob.writes("Three");
		yield* theServer.letsAnswersGo();
		yield* alice.untilShows("the wall", "One, Two, Three");

		yield* alice.losesConnection();
		yield* theServer.holdsAnswers();
		yield* alice.reconnects();
		yield* theServer.untilAnswerWaits();
		yield* bob.writes("Four");
		yield* theServer.letsAnswersGo();
		yield* alice.untilShows("the wall", "One, Two, Three, Four");
	},
);

notesApp.it(
	"a note moved to another list leaves the page of who reads the old one and appears on the page of who reads the new one, and two moves at once are both told",
	[
		wrote("erin", "Tulips", { list: "trip" }),
		wrote("erin", "Roses", { list: "garden" }),
		wrote("erin", "Pack", { list: "trip" }),
		joined("alice", "trip"),
		joined("bob", "garden"),
		joined("olivia", "trip"),
		joined("olivia", "garden"),
	],
	function* ({ alice, bob, erin, olivia, theServer }) {
		yield* alice.opens("my lists");
		yield* bob.opens("my lists");
		yield* olivia.opens("my lists");

		yield* outcomes([
			["erin moves the tulips", () => erin.moves(1, "garden"), "done"],
			["alice's trip", () => alice.shown("my lists"), ["Tulips, Pack", "Pack"]],
			["bob's garden", () => bob.shown("my lists"), ["Roses", "Tulips, Roses"]],
			["olivia's trip and garden", () => olivia.shown("my lists"), ["Tulips, Pack, Roses", "Pack, Tulips, Roses"]],
			[
				"read",
				() => Effect.map(theServer.wasRead(), (read) => read.toSorted()),
				["alice's lists", "bob's lists", "olivia's lists"].flatMap((lists) => [lists, lists]),
			],
		]);
		yield* theServer.holdsSaves();
		const moves = yield* Effect.forkScoped(Effect.all([erin.moves(2, "attic"), olivia.moves(3, "attic")], { concurrency: "unbounded" }));
		yield* theServer.untilAnswerWaits();
		yield* theServer.untilAnswerWaits();
		yield* theServer.letsSavesGo();
		yield* Fiber.join(moves);

		yield* outcomes([
			["alice's trip", () => alice.shown("my lists"), ["Tulips, Pack", "Pack", ""]],
			["bob's garden", () => bob.shown("my lists"), ["Roses", "Tulips, Roses", "Tulips"]],
		]);
	},
);

notesApp.it(
	"a view read by SQL that names nothing to follow stays as it was, and the log names it and says how to mark it",
	[wrote("alice", "Buy milk")],
	function* ({ alice, theServer }) {
		yield* alice.opens("the notes read by unmarked SQL");
		yield* alice.writes("Order the cake");

		yield* outcomes([
			["her screen", () => alice.shown("the notes read by unmarked SQL"), ["Buy milk"]],
			[
				"the log",
				() => theServer.warned(),
				[
					"Live query unmarked declares no reads and recorded no key, so no write reruns it. Mark its raw SQL reads with their keys or declare reads; reads: () => [] states that it reads nothing.",
				],
			],
		]);
	},
);
