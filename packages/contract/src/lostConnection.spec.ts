import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp, wrote } from "#test/notes/story.ts";

notesApp.it(
	"a note alice writes after a tunnel waits until the dead connection is replaced, is saved once, and a healthy connection is kept",
	[],
	function* ({ alice, theServer }) {
		yield* alice.opens("my notes");
		yield* alice.comesBack("online");
		yield* alice.comesBack("pageshow");
		yield* alice.writes("One");
		yield* alice.waits("5 seconds");
		expect(yield* alice.connections()).toMatchObject({ opened: 1 });

		yield* alice.entersTunnel();
		yield* alice.comesBack("online");
		yield* alice.startsWriting("Two");
		yield* alice.untilWaitsForConnection();
		yield* alice.waits("1 second");
		yield* alice.comesBack("pageshow");
		yield* alice.comesBack("visibilitychange");
		expect(yield* alice.waitingFor()).toBe("a connection");
		yield* alice.waits("1500 millis");
		yield* alice.reconnects();

		yield* outcomes([
			["her command ends", () => alice.commandFinishes(), "done"],
			["her screen", () => alice.sees("my notes"), "One, Two"],
			["saved", () => theServer.keepsNotes(), ["One", "Two"]],
			["connections", () => alice.connections(), { listening: true, open: 1, opened: 2 }],
		]);
	},
);

notesApp.it(
	"a note that was saved while the answer got lost ends as a lost connection, is not sent again, and stands on the page once",
	[],
	function* ({ alice, theServer }) {
		yield* alice.opens("my notes");
		yield* theServer.holds("replies");
		yield* alice.startsWriting("One");
		yield* theServer.untilAnswerWaits();
		yield* alice.losesConnection();
		const answer = yield* alice.commandFinishes();
		yield* theServer.letsGo("replies");
		yield* alice.reconnects();
		yield* alice.untilShows("my notes", "One");

		yield* outcomes([
			["her command ends", () => answer, "failed with rpc client error: SocketCloseError: 1006"],
			["saved", () => theServer.keepsNotes(), ["One"]],
		]);
	},
);

notesApp.it(
	"when the connection is lost after a note was saved and before alice sees it, her command ends once the new connection shows it",
	[],
	function* ({ alice, theServer }) {
		yield* alice.opens("my notes");
		yield* theServer.holdsAnswers();
		yield* alice.startsWriting("One");
		yield* alice.untilSaved();
		yield* theServer.untilAnswerWaits();
		yield* alice.losesConnection();
		yield* outcomes([
			["her command", () => alice.commandStates(), ["sent", "accepted"]],
			["her screen", () => alice.sees("my notes"), ""],
		]);

		yield* theServer.letsAnswersGo();
		yield* alice.reconnects();
		yield* outcomes([
			["her command ends", () => alice.commandFinishes(), "done"],
			["her screen", () => alice.sees("my notes"), "One"],
		]);
	},
);

notesApp.it(
	"a note that waited ten seconds for a connection, or that alice gave up, is not saved when the connection is back",
	[],
	function* ({ alice, theServer }) {
		yield* alice.opens("my notes");
		yield* alice.losesConnection();
		yield* alice.startsWriting("Waited too long");
		yield* alice.untilWaitsForConnection();
		yield* alice.waits("10 seconds");
		const late = yield* alice.commandFinishes();
		yield* alice.startsWriting("Given up");
		yield* alice.untilWaitsForConnection();
		const runs = yield* alice.commandRuns();
		yield* alice.givesUp();
		yield* alice.settles();
		yield* outcomes([
			["the late command ends", () => late, 'failed with rpc client error: SocketOpenError: timeout waiting for "open"'],
			["an app update waits for her note", runs, true],
			["an app update waits after she gave up", () => alice.commandRuns(), false],
			["her page waits for", () => alice.waitingFor(), "nothing"],
		]);

		yield* alice.networkReturns();
		yield* alice.waits("5 seconds");
		yield* alice.untilOnline();
		yield* alice.comesBack("online");
		yield* alice.writes("Sent");

		yield* outcomes([["saved", () => theServer.keepsNotes(), ["Sent"]]]);
	},
);

notesApp.it(
	"while the server takes no connections alice's app tries again after half a second, then twice as long each time, up to five seconds",
	[],
	function* ({ alice }) {
		yield* alice.asks("my notes");
		yield* alice.losesConnection();
		yield* alice.waitsOut("500 millis", "1 second", "2 seconds", "4 seconds", "5 seconds");
		yield* alice.networkReturns();
		yield* alice.waitsOut("5 seconds");
		yield* alice.untilOnline();
		expect(yield* alice.connections()).toMatchObject({ open: 1, opened: 7 });
	},
);

notesApp.it(
	"every time alice's connection is lost her app tries again after half a second, and her page is up to date as soon as it is connected",
	[wrote("alice", "One")],
	function* ({ alice, theServer }) {
		yield* alice.opens("my notes");
		for (const loss of ["first", "second", "third", "fourth", "fifth"]) {
			yield* alice.losesConnection();
			yield* theServer.changesByHand(1, `Changed during the ${loss} loss`);
			yield* alice.networkReturns();
			yield* alice.waitsOut("500 millis");
			yield* alice.untilShows("my notes", `Changed during the ${loss} loss`);
		}
		expect(yield* alice.connections()).toMatchObject({ open: 1, opened: 6 });
	},
);
