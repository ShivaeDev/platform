import { Effect, Fiber } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { waysBack } from "#test/notes/openComputer.ts";
import { notesApp, wrote } from "#test/notes/story.ts";

const wroteOne = wrote("alice", "One");

notesApp.it(
	"however alice comes back to her page, both open views show what changed meanwhile without news of it, and a page still hidden reads nothing",
	[wroteOne],
	function* ({ alice, theServer }) {
		yield* alice.opens("my notes", "note 1");
		for (const way of waysBack) {
			yield* theServer.changesByHand(1, `Changed before ${way}`);
			yield* alice.comesBack(way);
			yield* alice.settles();
			yield* outcomes([
				[`my notes after ${way}`, () => alice.sees("my notes"), `Changed before ${way}`],
				[`note 1 after ${way}`, () => alice.sees("note 1"), `Changed before ${way}`],
			]);
		}
		const read = yield* theServer.wasRead();
		yield* theServer.changesByHand(1, "Changed while hidden");
		yield* alice.comesBack("still hidden");
		yield* alice.settles();
		expect(yield* theServer.wasRead()).toStrictEqual(read);
	},
);

notesApp.it(
	"a page alice comes back to keeps what it shows and is not settled until its new answer is there, and settles on the old one when the network is gone",
	[wroteOne],
	function* ({ alice, theServer }) {
		yield* alice.opens("note 1");
		yield* theServer.changesByHand(1, "Two");
		yield* theServer.holds("answers");
		yield* alice.comesBack("visibilitychange");
		yield* theServer.untilHeld();
		yield* outcomes([
			["she sees", () => alice.sees("note 1"), "One"],
			["her page waits for", () => alice.waitingFor(), "an answer"],
		]);

		yield* theServer.letsGo("answers");
		yield* alice.settles();
		expect(yield* alice.sees("note 1")).toBe("Two");

		yield* alice.losesConnection();
		yield* theServer.changesByHand(1, "Three");
		yield* alice.comesBack("visibilitychange");
		yield* alice.settles();
		expect(yield* alice.sees("note 1")).toBe("Two");
	},
);

notesApp.it(
	"a view alice opens after she moved a note and before the move is saved lets her command end too, and her page is settled once the server has nothing left to do for it",
	[wroteOne],
	function* ({ alice, theServer }) {
		yield* theServer.holds("catchUps");
		yield* theServer.holds("saves");
		const moving = yield* Effect.forkScoped(alice.moves(1, "trip"));
		yield* theServer.untilHeld();
		yield* alice.opens("my notes");
		yield* theServer.letsGo("saves");
		yield* theServer.untilHeld();
		yield* outcomes([
			["her command ends", () => Fiber.join(moving), "done"],
			["her screen", () => alice.sees("my notes"), "One"],
			["her page waits for", () => alice.waitingFor(), "the end of a catch-up"],
		]);

		yield* theServer.letsGo("catchUps");
		yield* alice.settles();
	},
);

notesApp.it(
	"a connection that is lost while alice's page catches up takes nothing with it: her next command that needs a catch-up ends too",
	[wroteOne],
	function* ({ alice, theServer }) {
		yield* theServer.holds("catchUps");
		yield* theServer.holds("saves");
		const moving = yield* Effect.forkScoped(alice.moves(1, "trip"));
		yield* theServer.untilHeld();
		yield* alice.opens("my notes");
		yield* theServer.letsGo("saves");
		yield* theServer.untilHeld();
		yield* alice.losesConnection();
		yield* alice.reconnects();
		yield* theServer.letsGo("catchUps");
		yield* alice.waitsOut("500 millis");
		expect(yield* Fiber.join(moving)).toBe("done");
		yield* alice.settles();

		yield* theServer.holds("saves");
		const movingBack = yield* Effect.forkScoped(alice.moves(1, "home"));
		yield* theServer.untilHeld();
		yield* alice.opens("note 1");
		yield* theServer.letsGo("saves");
		expect(yield* Fiber.join(movingBack)).toBe("done");
	},
);

notesApp.it(
	"a catch-up that the server breaks on while alice's connection stays open is asked again, and her command ends",
	[wroteOne],
	function* ({ alice, theServer }) {
		yield* theServer.fails({ nextCatchUp: "breaks the server" });
		yield* theServer.holds("saves");
		const moving = yield* Effect.forkScoped(alice.moves(1, "trip"));
		yield* theServer.untilHeld();
		yield* alice.opens("my notes");
		yield* theServer.letsGo("saves");
		yield* alice.keepsTrying();
		yield* outcomes([
			["her command ends", () => Fiber.join(moving), "done"],
			["catch-ups asked", () => theServer.catchUpsAsked(), 2],
			["her connections", () => alice.connections(), { listening: true, open: 1, opened: 1 }],
		]);
	},
);

notesApp.it(
	"an app that alice closes leaves no connection and no listener behind, and nothing is read for her again",
	[wroteOne],
	function* ({ alice, bob, theServer }) {
		yield* alice.opens("the wall");
		yield* bob.opens("bob's notes");
		expect(yield* alice.connections()).toStrictEqual({ listening: true, open: 1, opened: 1 });

		yield* alice.closes();
		yield* alice.untilOffline();
		const read = yield* theServer.wasRead();
		yield* bob.writes("Two");
		yield* bob.untilShows("bob's notes", "Two");

		yield* outcomes([
			["her connections", () => alice.connections(), { listening: false, open: 0, opened: 1 }],
			["read for anybody since", () => Effect.map(theServer.wasRead(), (all) => all.slice(read.length)), ["bob's notes"]],
		]);
	},
);
