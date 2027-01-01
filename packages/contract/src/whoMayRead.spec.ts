import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { isAdmin, mayRead, notesApp, signedOut, wrote } from "#test/notes/story.ts";

const DENIED = "failed with query read denied: Read not allowed for query";

notesApp.it(
	"alice, her guest bob and the admin olivia read what the roster lets them, and everybody else is denied before any note is read",
	[wrote("alice", "Buy milk"), wrote("bob", "Call mum"), mayRead("bob", "alice"), isAdmin("olivia")],
	function* ({ alice, bob, erin, olivia, theServer, theVisitor }) {
		yield* outcomes([
			["erin asks for alice's notes", () => erin.asks("alice's notes"), `${DENIED} of`],
			["erin watches them", () => erin.listens("alice's notes"), `${DENIED} of`],
			["a visitor asks for them", () => theVisitor.asks("alice's notes"), `${DENIED} of`],
			["a visitor asks for the notice board, a contract written by hand", () => theVisitor.asks("the notice board"), `${DENIED} read`],
			["a visitor watches them", () => theVisitor.listens("alice's notes"), `${DENIED} of`],
			["alice asks for every note", () => alice.asks("every note"), `${DENIED} all`],
			["alice watches every note", () => alice.listens("every note"), `${DENIED} all`],
			["a visitor asks for a query that names no policy", () => theVisitor.asks("my notes"), `${DENIED} mine`],
			["a visitor watches it", () => theVisitor.listens("my notes"), `${DENIED} mine`],
			["read so far", () => theServer.wasRead(), []],
			["alice asks for her notes", () => alice.asks("alice's notes"), "Buy milk"],
			["bob asks for them", () => bob.asks("alice's notes"), "Buy milk"],
			["bob asks for the notice board", () => bob.asks("the notice board"), "alice: Buy milk, bob: Call mum"],
			["bob watches them", () => bob.listens("alice's notes"), "listening"],
			["bob hears", () => bob.heard(1), ["Buy milk"]],
			["olivia asks for every note", () => olivia.asks("every note"), "alice: Buy milk, bob: Call mum"],
			["olivia watches every note", () => olivia.listens("every note"), "listening"],
			["alice asks for the query that names no policy", () => alice.asks("my notes"), "Buy milk"],
		]);
	},
);

notesApp.it(
	"a command that runs the query for alice's notes copies them for her guest bob and is denied for erin, before any note is read",
	[wrote("alice", "Buy milk"), mayRead("bob", "alice")],
	function* ({ bob, erin, theServer }) {
		yield* outcomes([
			["erin copies alice's notes", () => erin.copies("alice"), `${DENIED} of`],
			["read for her", () => theServer.wasRead(), []],
			["erin's notes", () => erin.asks("my notes"), ""],
			["bob copies them", () => bob.copies("alice"), "done"],
			["bob's notes", () => bob.asks("my notes"), "Buy milk"],
		]);
	},
);

const WITHDRAWN = "query read denied: Read not allowed for query of";
const ended = `failed with ${WITHDRAWN}`;

notesApp.it(
	"when bob may no longer read alice's open notes, his view ends without naming a note, and nothing she writes from then on is read for him",
	[wrote("alice", "Buy milk"), mayRead("bob", "alice")],
	function* ({ alice, bob, theServer }) {
		yield* bob.opens("alice's notes");
		yield* theServer.forbids("bob", "alice");

		yield* alice.writes("Plan bob's surprise");
		yield* outcomes([["bob's page", () => bob.shown("alice's notes"), ["Buy milk", ended]]]);
		yield* alice.writes("Order the cake");

		yield* outcomes([
			["bob's page after her next note", () => bob.shown("alice's notes"), ["Buy milk", ended]],
			["read for him", () => theServer.wasRead(), ["alice's notes"]],
		]);
	},
);

notesApp.it(
	"a person whose access ends is told so at each change of what they watched, and a change to notes a person does not watch never reaches them",
	[wrote("alice", "Buy milk"), wrote("bob", "Call mum"), mayRead("bob", "alice")],
	function* ({ alice, bob, erin, theServer }) {
		yield* bob.listens("alice's notes");
		yield* bob.heard(1);
		yield* erin.listens("my notes");
		yield* erin.heard(1);
		yield* theServer.forbids("bob", "alice");

		yield* alice.writes("Plan bob's surprise");
		const afterAlice = yield* bob.heard(2);
		yield* bob.writes("Pay the rent");
		yield* alice.writes("Order the cake");
		yield* erin.writes("Water the plants");

		yield* outcomes([
			["bob after alice's note", afterAlice, ["Buy milk", WITHDRAWN]],
			["bob after his own note and her next", () => bob.heard(3), ["Buy milk", WITHDRAWN, WITHDRAWN]],
			["erin", () => erin.heard(2), ["", "Water the plants"]],
			["questions to the roster, one for each update", () => theServer.rosterAsked(), Array.from({ length: 3 }, () => "may bob read alice's notes?")],
			["read for them", () => theServer.wasRead(), ["alice's notes", "erin's own notes", "erin's own notes"]],
		]);
	},
);

notesApp.it(
	"a view bob goes back to starts with what it showed, unless he lost access to it",
	[wrote("alice", "Buy milk"), mayRead("bob", "alice")],
	function* ({ alice, bob, theServer }) {
		yield* bob.opens("alice's notes");
		yield* bob.closesView("alice's notes");
		yield* bob.timePasses("1 second");
		const allowed = yield* bob.glimpses("alice's notes");

		yield* theServer.forbids("bob", "alice");
		yield* alice.writes("Order the cake");
		yield* bob.untilShows("alice's notes", ended);
		yield* bob.closesView("alice's notes");
		yield* bob.timePasses("1 second");

		yield* outcomes([
			["while he may read them", allowed, "Buy milk"],
			["after he lost access", () => bob.glimpses("alice's notes"), "nothing yet"],
		]);
	},
);

notesApp.it(
	"bob's ended view shows alice's notes again with her next change once he may read them again",
	[wrote("alice", "Buy milk"), mayRead("bob", "alice")],
	function* ({ alice, bob, theServer }) {
		yield* bob.opens("alice's notes");
		yield* theServer.forbids("bob", "alice");
		yield* alice.writes("Order the cake");
		yield* bob.untilShows("alice's notes", ended);

		yield* theServer.allows("bob", "alice");
		yield* alice.writes("Clean up");

		yield* outcomes([["bob's page", () => bob.shown("alice's notes"), ["Buy milk", ended, "Buy milk, Order the cake, Clean up"]]]);
	},
);

notesApp.it(
	"a refused page asks only when bob opens or refreshes it, so it stays refused through his own command and a minute until he refreshes it",
	[wrote("alice", "Buy milk")],
	function* ({ bob, theServer }) {
		yield* bob.opens("alice's notes");
		yield* bob.refreshes("alice's notes");
		yield* theServer.allows("bob", "alice");

		yield* bob.writes("Ask alice");
		yield* bob.timePasses("1 minute");
		yield* outcomes([
			["bob's page", () => bob.shown("alice's notes"), [`${DENIED} of`]],
			["questions to the roster", () => theServer.rosterAsked(), ["may bob read alice's notes?", "may bob read alice's notes?"]],
		]);
		yield* bob.refreshes("alice's notes");

		yield* outcomes([["bob's page after a refresh", () => bob.shown("alice's notes"), [`${DENIED} of`, "Buy milk"]]]);
	},
);

notesApp.it(
	"a page refused to a visitor opens once when they sign in",
	[signedOut("bob"), wrote("alice", "Buy milk"), mayRead("bob", "alice")],
	function* ({ bob, theServer }) {
		yield* bob.opens("alice's notes");

		yield* bob.signsIn();
		yield* bob.untilShows("alice's notes", "Buy milk");
		yield* bob.timePasses("1 minute");

		yield* outcomes([
			["bob's page", () => bob.shown("alice's notes"), [`${DENIED} of`, "Buy milk"]],
			["read for him", () => theServer.wasRead(), ["alice's notes"]],
		]);
	},
);

const RESTING = "failed with service unavailable: The notes app is resting. Try again in a minute.";

notesApp.it(
	"while the roster is down, asking, watching and an open subscription answer that the app is unavailable, never that bob is denied or allowed",
	[wrote("alice", "Buy milk"), mayRead("bob", "alice")],
	function* ({ alice, bob, erin, theServer }) {
		yield* bob.listens("alice's notes");
		yield* theServer.fails({ roster: "is down" });
		yield* alice.writes("Order the cake");

		yield* outcomes([
			["bob's open subscription", () => bob.listeningEnds(), RESTING],
			["bob asks", () => bob.asks("alice's notes"), RESTING],
			["bob watches", () => bob.listens("alice's notes"), RESTING],
			["erin asks", () => erin.asks("alice's notes"), RESTING],
			["read for him", () => theServer.wasRead(), ["alice's notes"]],
		]);
	},
);

notesApp.it(
	"a page opened while the roster is down says the app is unavailable, also after a refresh, and shows the notes by itself once the roster is back",
	[wrote("alice", "Buy milk"), mayRead("bob", "alice")],
	function* ({ bob, theServer }) {
		yield* theServer.fails({ roster: "is down" });
		yield* bob.opens("alice's notes");
		yield* bob.refreshes("alice's notes");
		yield* bob.untilShows("alice's notes", RESTING);

		yield* theServer.recovers();
		yield* bob.timePasses("1 minute");
		yield* bob.untilShows("alice's notes", "Buy milk");

		yield* outcomes([["bob's page", () => bob.shown("alice's notes"), [RESTING, "Buy milk"]]]);
	},
);

notesApp.it("a host whose queries forgot their read policy does not start and names each of them", [], function* ({ theServer }) {
	expect(yield* theServer.startsWithoutPolicies()).toBe(
		"failed with missing read policies: Declare a readPolicy on queries: archive.list, letters.get, letters.list",
	);
});

notesApp.it(
	"the notice board closes to everybody when the running app loses its read policy",
	[wrote("alice", "Buy milk")],
	function* ({ alice, theServer }) {
		yield* theServer.losesPolicyOfBoard();

		yield* outcomes([
			[
				"alice asks for it",
				() => alice.asks("the notice board"),
				"failed with missing read policy: Declare a readPolicy on query read before reading it or subscribing",
			],
			["read so far", () => theServer.wasRead(), []],
		]);
	},
);

notesApp.it("watching over plain HTTP answers that it needs the socket", [wrote("alice", "Buy milk")], function* ({ aliceOverHttp }) {
	expect(yield* aliceOverHttp.listens("alice's notes")).toBe("failed with web socket required: notes.$changes needs the WebSocket protocol");
});

notesApp.it(
	"bob signs in in alice's browser: he reads and writes as himself while her page is still open, and neither sees the other's notes",
	[wrote("alice", "Buy milk"), wrote("bob", "Call mum"), isAdmin("olivia")],
	function* ({ alice, bobAtAlicesComputer: bob, bobSignsInAtAlicesComputer, olivia }) {
		yield* alice.signsIn();
		yield* alice.opens("my notes");
		yield* bobSignsInAtAlicesComputer();
		yield* bob.opens("my notes");

		yield* outcomes([
			["what bob writes", () => bob.writes("Pay rent"), "done"],
			["what her page writes", () => alice.writes("Feed the cat"), "done"],
			["whose notes they are", () => olivia.asks("every note"), "alice: Buy milk, bob: Call mum, bob: Pay rent, alice: Feed the cat"],
			["what bob has seen", () => bob.shown("my notes"), ["Call mum", "Call mum, Pay rent"]],
			["what her page has shown", () => alice.shown("my notes"), ["Buy milk", "Buy milk, Feed the cat"]],
		]);
	},
);
