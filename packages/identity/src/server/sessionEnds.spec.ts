import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn } from "#test/app/story.ts";
import { everyStream } from "#test/app/streamVerbs.ts";

const UNAUTHORIZED = "failed with unauthorized";
const alice = signedIn("alice");
const page = { cookie: "alice", from: "the app" };

for (const device of ["a browser", "the installed app", "the phone's widgets"] as const) {
	app.it(`whoever uses the app in ${device} once a month is never asked to sign in again`, [], function* ({ comesBack }) {
		expect(yield* comesBack("dana", { every: "30 days", through: device, times: 6 })).toStrictEqual(Array.from({ length: 6 }, () => "signed in"));
	});
}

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
	"when alice has signed out and a change reaches her and bob at once, their sessions are looked up together, and only hers ends",
	[signedIn("alice", "bob")],
	function* ({ announceChange, follows, nextUpdate, sessionsInEachLookup, signsOut, streamEnding }) {
		yield* follows(page, "note", "alice's note");
		yield* follows({ cookie: "bob", from: "the app" }, "note", "bob's note");
		yield* signsOut(page);

		yield* announceChange();

		yield* outcomes([
			["bob's open note", () => nextUpdate("bob's note"), "Unchanged"],
			["alice's", () => streamEnding("alice's note"), UNAUTHORIZED],
			["sessions in each lookup", () => sessionsInEachLookup(), [2]],
		]);
	},
);

app.it(
	"alice stays signed in for 90 days without a visit, and then her requests are unauthorized and the next change ends her open stream",
	[alice],
	function* ({ announceChange, follows, profile, streamEndings, timePasses }) {
		yield* follows(page, "note");

		yield* timePasses("89 days");
		expect(yield* profile(page)).toBe("alice's profile");

		yield* timePasses("1 day");
		yield* announceChange();
		yield* outcomes([
			["request", () => profile(page), UNAUTHORIZED],
			["stream", () => streamEndings(), { note: UNAUTHORIZED }],
		]);
	},
);

app.it("a visitor who never signed in keeps hearing of changes on a public page", [], function* ({ announceChange, follows, nextUpdate }) {
	yield* follows({ from: "the app" }, "greeting");

	yield* announceChange();

	expect(yield* nextUpdate("greeting")).toBe("Unchanged");
});

app.it(
	"when alice loses the role that reads notes her open stream is denied the next one, and it resumes once she has the role again",
	[alice],
	function* ({ announceChange, becomes, follows, nextUpdate }) {
		yield* follows(page, "note");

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
	function* ({ announceChange, disconnectsGitHub, follows, nextUpdate }) {
		yield* follows(page, "repositories");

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
			["the first sweep", () => sweeps(), { announced: ["identity.sessions", "identity.sessions:*"], removed: 1 }],
			["alice's stored sessions", () => storedSessions("alice"), []],
			["bob's stored sessions", () => storedSessions("bob"), ["valid"]],
			["bob's profile", () => profile({ bearer: "bob" }), "bob's profile"],
			["the next sweep", () => sweeps(), { announced: [], removed: 0 }],
		]);
	},
);
