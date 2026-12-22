import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn } from "#test/app/story.ts";
import { everyStream } from "#test/app/streamVerbs.ts";

const UNAUTHORIZED = "failed with unauthorized";
const alice = signedIn("alice");
const page = { cookie: "alice", from: "the app" };

app.it(
	"once alice signs out, her next request is unauthorized and every stream she left open ends within thirty seconds",
	[alice],
	function* ({ followsEverything, profile, recheckPasses, signsOut, streamEndings }) {
		yield* followsEverything(page);

		yield* signsOut(page);
		expect(yield* profile(page)).toBe(UNAUTHORIZED);

		yield* recheckPasses();
		expect(yield* streamEndings()).toStrictEqual(everyStream(UNAUTHORIZED));
	},
);

app.it(
	"while the session storage is down, every stream alice left open ends as auth unavailable at the next check",
	[alice],
	function* ({ followsEverything, recheckPasses, sessionStorageFails, streamEndings }) {
		yield* followsEverything(page);

		yield* sessionStorageFails();
		yield* recheckPasses();

		expect(yield* streamEndings()).toStrictEqual(everyStream("failed with auth unavailable"));
	},
);

app.it(
	"one session lookup per connection checks all the streams alice has open on it",
	[alice],
	function* ({ followsEverything, openConnections, recheckPasses, sessionLookups }) {
		yield* followsEverything(page);
		const before = yield* sessionLookups();

		yield* recheckPasses();

		expect((yield* sessionLookups()) - before).toBe(yield* openConnections());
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
			["stream", () => streamEndings(), { "note over socket": UNAUTHORIZED }],
		]);
	},
);

app.it(
	"a change that reaches alice's stream after she signed out ends it at once, before any interval passes",
	[alice],
	function* ({ announceChange, followsNote, signsOut, streamEndings }) {
		yield* followsNote(page);

		yield* signsOut(page);
		yield* announceChange();

		expect(yield* streamEndings()).toStrictEqual({ "note over socket": UNAUTHORIZED });
	},
);

app.it(
	"a visitor who never signed in keeps a public stream open past every check",
	[],
	function* ({ announceChange, followsGreeting, nextUpdate, recheckPasses }) {
		yield* followsGreeting({ from: "the app" });

		yield* recheckPasses();
		yield* announceChange();

		expect(yield* nextUpdate("greeting")).toBe("Unchanged");
	},
);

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
