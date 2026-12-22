import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn } from "#test/app/story.ts";
import { everyStream } from "#test/app/streamVerbs.ts";

const UNAUTHORIZED = "failed with unauthorized";
const alice = signedIn("alice");
const page = { cookie: "alice", from: "the app" };

app.it(
	"once alice signs out, her next request is unauthorized and everything she left open ends at the next change",
	[alice],
	function* ({ announceChange, followsEverything, profile, signsOut, streamEndings }) {
		yield* followsEverything(page);

		yield* signsOut(page);
		expect(yield* profile(page)).toBe(UNAUTHORIZED);

		yield* announceChange();
		expect(yield* streamEndings()).toStrictEqual(everyStream(UNAUTHORIZED));
	},
);

app.it(
	"while the session storage is down, everything alice left open ends as auth unavailable at the next change",
	[alice],
	function* ({ announceChange, followsEverything, sessionStorageFails, streamEndings }) {
		yield* followsEverything(page);

		yield* sessionStorageFails();
		yield* announceChange();

		expect(yield* streamEndings()).toStrictEqual(everyStream("failed with auth unavailable"));
	},
);

app.it(
	"alice stays signed in for the hour the app configured, and then her requests are unauthorized and the next change ends her open stream",
	[alice],
	function* ({ announceChange, followsNote, profile, streamEndings, timePasses }) {
		yield* followsNote(page);

		yield* timePasses("59 minutes");
		expect(yield* profile(page)).toBe("alice's profile");

		yield* timePasses("1 minute");
		yield* announceChange();
		yield* outcomes([
			["request", () => profile(page), UNAUTHORIZED],
			["stream", () => streamEndings(), { note: UNAUTHORIZED }],
		]);
	},
);

app.it("a visitor who never signed in keeps hearing of changes on a public page", [], function* ({ announceChange, followsGreeting, nextUpdate }) {
	yield* followsGreeting({ from: "the app" });

	yield* announceChange();

	expect(yield* nextUpdate("greeting")).toBe("Unchanged");
});

app.it(
	"when alice loses the role that reads notes her open stream is denied the next one, and it resumes once she has the role again",
	[alice],
	function* ({ announceChange, becomes, followsNote, nextUpdate }) {
		yield* followsNote(page);

		yield* becomes("alice", "guest");
		yield* announceChange();
		expect(yield* nextUpdate("note")).toBe("QueryReadDenied");

		yield* becomes("alice", "member");
		yield* announceChange();
		expect(yield* nextUpdate("note")).toBe("alice's note for a member");
	},
);

app.it(
	"once alice disconnects GitHub, the repositories she has open are denied the next change",
	[alice],
	function* ({ announceChange, disconnectsGitHub, followsRepositories, nextUpdate }) {
		yield* followsRepositories(page);

		yield* disconnectsGitHub("alice");
		yield* announceChange();

		expect(yield* nextUpdate("repositories")).toBe("QueryReadDenied");
	},
);

app.it(
	"the worker's sweep removes alice's expired session, keeps bob signed in and refreshes the open session lists once",
	[signedIn("alice", "bob")],
	function* ({ expireStoredSessions, profile, storedSessions, sweeps }) {
		yield* expireStoredSessions("alice");
		expect(yield* storedSessions("alice")).toStrictEqual(["expired"]);

		yield* outcomes([
			["the first sweep", () => sweeps(), { announced: ["identity.sessions"], removed: 1 }],
			["alice's stored sessions", () => storedSessions("alice"), []],
			["bob's stored sessions", () => storedSessions("bob"), ["valid"]],
			["bob's profile", () => profile({ bearer: "bob" }), "bob's profile"],
			["the next sweep", () => sweeps(), { announced: [], removed: 0 }],
		]);
	},
);
