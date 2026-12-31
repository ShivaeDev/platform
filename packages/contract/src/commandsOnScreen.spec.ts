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
		yield* theServer.holds("answers");
		const writing = yield* Effect.forkScoped(alice.writes("Order the cake"));
		yield* alice.untilSaved();
		yield* theServer.untilHeld();

		yield* outcomes([
			["her command", () => alice.commandStates(), ["sent", "accepted"]],
			["her page waits for", () => alice.waitingFor(), "1 not yet on the screen"],
			["her screen", () => alice.sees("alice's notes"), "Buy milk"],
		]);
		yield* theServer.letsGo("answers");

		yield* outcomes([
			["her command ends", () => Fiber.join(writing), "done"],
			["her command", () => alice.commandStates(), ["sent", "accepted", "reflected"]],
			["her screen", () => alice.sees("alice's notes"), "Buy milk, Order the cake"],
			["her page waits for", () => alice.waitingFor(), "nothing"],
			["bob's screen", () => bob.shown("alice's notes"), ["Buy milk", "Buy milk, Order the cake"]],
			["read by the two pages, which prepared many more views", () => theServer.wasRead(), Array.from({ length: 4 }, () => "alice's notes")],
		]);
	},
);

notesApp.it(
	"when the change is on alice's screen before the answer to her command arrives, her command is done with that answer and her page asks for nothing more",
	[],
	function* ({ alice, bob, theServer }) {
		yield* alice.opens("the wall");
		yield* theServer.holds("catchUps");
		const writing = yield* Effect.forkScoped(alice.writes("Order the cake"));
		yield* theServer.untilHeld();
		yield* Effect.forkScoped(bob.writes("Buy milk"));
		yield* alice.untilShows("the wall", "Order the cake, Buy milk");
		expect(yield* alice.commandStates()).toStrictEqual(["sent"]);
		yield* theServer.letsGo("catchUps");

		yield* outcomes([
			["her command ends", () => Fiber.join(writing), "done"],
			["catch-ups her page asked for", () => theServer.catchUpsAsked(), 0],
		]);
	},
);

notesApp.it("a view alice opens while her note is still being saved shows it before her command is done", [], function* ({ alice, theServer }) {
	yield* theServer.holds("saves");
	const writing = yield* Effect.forkScoped(alice.writes("Order the cake"));
	yield* theServer.untilHeld();
	yield* theServer.holds("answers");
	yield* alice.startsOpening("my notes");
	yield* theServer.untilHeld();
	yield* theServer.letsGo("saves");
	yield* alice.untilSaved();
	const whileReading = yield* alice.commandStates();
	yield* theServer.letsGo("answers");

	yield* outcomes([
		["her command while the view is read", whileReading, ["sent", "accepted"]],
		["her command ends", () => Fiber.join(writing), "done"],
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
	"alice's command is done when all it saved is on her screen, though it saved in several steps, her connection was gone or the server had lost its news",
	[],
	function* ({ alice, theServer }) {
		yield* alice.opens("my notes");
		yield* outcomes([
			["alice writes three notes, each saved on its own", () => alice.writes(["One", "Two", "Three"]), "done"],
			["her screen", () => alice.sees("my notes"), "One, Two, Three"],
		]);
		yield* theServer.holds("answers");
		const writingFour = yield* Effect.forkScoped(alice.writes("Four"));
		yield* alice.untilSaved();
		yield* theServer.untilHeld();
		yield* alice.losesConnection();
		const offline = yield* alice.waitingFor();
		yield* theServer.letsGo("answers");
		yield* alice.reconnects();
		yield* outcomes([
			["her page while she is offline waits for", offline, "1 not yet on the screen"],
			["her command ends", () => Fiber.join(writingFour), "done"],
			["her screen", () => alice.sees("my notes"), "One, Two, Three, Four"],
		]);

		yield* theServer.losesDatabaseNews();
		const writingFive = yield* Effect.forkScoped(alice.writes("Five"));
		yield* alice.untilSaved();
		const uninformed = yield* alice.sees("my notes");
		yield* outcomes([
			["her screen while the server hears nothing", uninformed, "One, Two, Three, Four"],
			["her command ends once it hears again", () => theServer.hearsDatabaseNewsAgain(Fiber.join(writingFive)), "done"],
			["her screen", () => alice.sees("my notes"), "One, Two, Three, Four, Five"],
		]);
	},
);

notesApp.it(
	"the server confirms a command behind everything it changed, and only to the page that sent it",
	[mayRead("bob", "alice"), isAdmin("alice")],
	function* ({ alice, bob, theServer }) {
		yield* alice.listens("alice's notes");
		yield* bob.listens("alice's notes");
		yield* alice.sendsNumbered("One", 7);
		const first = yield* alice.heard(3);
		yield* bob.heard(2);
		yield* theServer.holds("answers");
		yield* alice.sendsNumbered("Two", 8);
		yield* theServer.untilHeld();
		yield* theServer.untilHeld();
		yield* alice.sendsNumbered("Three", 9);
		yield* theServer.letsGo("answers");

		yield* outcomes([
			["alice hears", first, ["", "One", "confirmed 7"]],
			["alice hears just before 9 is confirmed", () => Effect.map(alice.heardBeforeConfirmed(9), (updates) => updates.at(-1)), "One, Two, Three"],
			["bob hears", () => bob.heard(4), ["", "One", "One, Two", "One, Two, Three"]],
		]);
	},
);
