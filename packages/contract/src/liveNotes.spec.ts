import { Effect, Fiber } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { isAdmin, joined, mayRead, notesApp, wrote } from "#test/notes/story.ts";

notesApp.it(
	"a note alice saves appears on bob's screen and on hers, and her command is done only once her own screen shows it",
	[wrote("alice", "Buy milk"), mayRead("bob", "alice")],
	function* ({ alice, bob, theServer }) {
		yield* alice.opens("alice's notes");
		yield* bob.opens("alice's notes");
		yield* theServer.holdsAnswers();
		yield* alice.startsWriting("Order the cake");
		yield* alice.untilSaved();
		yield* theServer.untilAnswerWaits();

		yield* outcomes([
			["her command", () => alice.commandStates(), ["sent", "accepted"]],
			["her page waits for", () => alice.waitingFor(), "1 not yet on the screen"],
			["her screen", () => alice.sees("alice's notes"), "Buy milk"],
		]);
		yield* theServer.letsAnswersGo();

		yield* outcomes([
			["her command ends", () => alice.commandFinishes(), "done"],
			["her command", () => alice.commandStates(), ["sent", "accepted", "reflected"]],
			["her screen", () => alice.sees("alice's notes"), "Buy milk, Order the cake"],
			["her page waits for", () => alice.waitingFor(), "nothing"],
			["bob's screen", () => bob.shown("alice's notes"), ["Buy milk", "Buy milk, Order the cake"]],
			["read by the two pages, which prepared many more views", () => theServer.wasRead(), Array.from({ length: 4 }, () => "alice's notes")],
		]);
	},
);

notesApp.it("a view alice opens while her note is still being saved shows it before her command is done", [], function* ({ alice, theServer }) {
	yield* theServer.holdsSaves();
	yield* alice.startsWriting("Order the cake");
	yield* theServer.untilAnswerWaits();
	yield* theServer.holdsAnswers();
	yield* alice.startsOpening("my notes");
	yield* theServer.untilAnswerWaits();
	yield* theServer.letsSavesGo();
	yield* alice.untilSaved();
	const whileReading = yield* alice.commandStates();
	yield* theServer.letsAnswersGo();

	yield* outcomes([
		["her command while the view is read", whileReading, ["sent", "accepted"]],
		["her command ends", () => alice.commandFinishes(), "done"],
		["her screen", () => alice.sees("my notes"), "Order the cake"],
	]);
});

notesApp.it(
	"a command that changed nothing, because it was refused after it had written or had nothing to do, leaves nobody waiting and no view read again",
	[wrote("alice", "Buy milk", { list: "trip" }), joined("alice", "trip")],
	function* ({ alice, theServer }) {
		yield* alice.opens("my lists");
		yield* outcomes([
			["alice moves the note to the archive", () => alice.moves(1, "archive"), "failed with conflict: The archive takes no notes"],
			["her command", () => alice.commandStates(), ["sent"]],
			["her page waits for", () => alice.waitingFor(), "nothing"],
			["alice tidies up", () => alice.tidies(), "done"],
			["her page waits for", () => alice.waitingFor(), "nothing"],
			["her screen", () => alice.shown("my lists"), ["Buy milk"]],
			["read", () => theServer.wasRead(), ["alice's lists"]],
		]);
	},
);

notesApp.it(
	"each of alice's open views is read again by the changes that concern it and by no other",
	[wrote("alice", "Buy milk"), wrote("bob", "Pack", { list: "trip" }), joined("alice", "trip"), isAdmin("alice")],
	function* ({ alice, bob }) {
		yield* alice.opens("alice's notes", "my notes", "note 1", "alice's day 2", "the wall", "every note", "my lists", "the trip by SQL");
		const everybodys = ["every note", "the wall"];
		const hers = ["alice's notes", "alice's own notes"];
		const trip = ["alice's lists", "trip by SQL"];

		yield* outcomes([
			["bob writes a note", () => alice.rereadsAfter(bob.writes("Call mum")), everybodys],
			["bob writes on the trip", () => alice.rereadsAfter(bob.writes("Tickets", { list: "trip" })), [...trip, ...everybodys].sort()],
			["bob changes alice's note", () => alice.rereadsAfter(bob.edits(1, "Buy oat milk")), [...everybodys, ...hers, "note 1"].sort()],
			["bob changes another", () => alice.rereadsAfter(bob.edits(3, "Call dad")), everybodys],
			["alice writes for day 1", () => alice.rereadsAfter(alice.writes("Water the plants")), [...everybodys, ...hers].sort()],
			["alice writes for day 2", () => alice.rereadsAfter(alice.writes("Clean up", { day: 2 })), [...everybodys, ...hers, "alice's day 2"].sort()],
			["bob clears day 3", () => alice.rereadsAfter(bob.clears(3)), []],
			["bob clears day 2", () => alice.rereadsAfter(bob.clears(2)), [...everybodys, ...hers, ...trip, "alice's day 2", "note 1"].sort()],
		]);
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
		yield* theServer.findsListsBroken();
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
	"a note moved to another list leaves the page of who reads the old one and appears on the page of who reads the new one, and two moves at once are each told once",
	[
		wrote("erin", "Tulips", { list: "trip" }),
		wrote("erin", "Roses", { list: "garden" }),
		wrote("erin", "Pack", { list: "trip" }),
		joined("alice", "trip"),
		joined("bob", "garden"),
	],
	function* ({ alice, bob, erin, olivia, theServer }) {
		yield* alice.opens("my lists");
		yield* bob.opens("my lists");

		yield* outcomes([
			["erin moves the tulips", () => erin.moves(1, "garden"), "done"],
			["alice's trip", () => alice.shown("my lists"), ["Tulips, Pack", "Pack"]],
			["bob's garden", () => bob.shown("my lists"), ["Roses", "Tulips, Roses"]],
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
			[
				"read",
				() => Effect.map(theServer.wasRead(), (read) => read.toSorted()),
				["alice's lists", "bob's lists"].flatMap((lists) => [lists, lists, lists]),
			],
		]);
	},
);

notesApp.it(
	"alice's command is done when all it saved is on her screen, though it saved in several steps, her connection was gone or the server had lost its news",
	[],
	function* ({ alice, theServer }) {
		yield* alice.opens("my notes");
		yield* outcomes([
			["alice writes three notes, each saved on its own", () => alice.writesSeveral("One", "Two", "Three"), "done"],
			["her screen", () => alice.sees("my notes"), "One, Two, Three"],
		]);
		yield* theServer.holdsAnswers();
		yield* alice.startsWriting("Four");
		yield* alice.untilSaved();
		yield* theServer.untilAnswerWaits();
		yield* alice.losesConnection();
		const offline = yield* alice.waitingFor();
		yield* theServer.letsAnswersGo();
		yield* alice.reconnects();
		yield* outcomes([
			["her page while she is offline waits for", offline, "1 not yet on the screen"],
			["her command ends", () => alice.commandFinishes(), "done"],
			["her screen", () => alice.sees("my notes"), "One, Two, Three, Four"],
		]);

		yield* theServer.losesDatabaseNews();
		yield* alice.startsWriting("Five");
		yield* alice.untilSaved();
		const uninformed = yield* alice.sees("my notes");
		yield* theServer.hearsDatabaseNewsAgain();
		yield* outcomes([
			["her screen while the server hears nothing", uninformed, "One, Two, Three, Four"],
			["her command ends", () => alice.commandFinishes(), "done"],
			["her screen", () => alice.sees("my notes"), "One, Two, Three, Four, Five"],
		]);
	},
);

notesApp.it("the server confirms a command only to the page that sent it", [mayRead("bob", "alice")], function* ({ alice, bob }) {
	yield* bob.listens(["alice's notes"]);
	yield* alice.opens("my notes");
	yield* alice.writes("One");
	yield* alice.writes("Two");

	expect(yield* bob.heard(3)).toStrictEqual(["", "One", "One, Two"]);
});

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
