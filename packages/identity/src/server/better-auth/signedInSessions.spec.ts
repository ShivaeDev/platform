import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { secondDevice, signedInAs } from "#test/app/memberTraits.ts";
import { app } from "#test/app/story.ts";

const UNAUTHORIZED = "failed with unauthorized";
const owner = { cookie: "owner" };
const people = signedInAs({ bob: "member", owner: "owner" });

app.it(
	"the owner sees every session with its person and its times, the one used last first",
	[people, secondDevice("bob", "bob's phone", "1 minute")],
	function* ({ isUsed, listsSessions }) {
		yield* isUsed("owner", "1 minute");
		const bob = { email: "bob@example.test", id: "bob", name: "bob" };
		const started = { expiresAt: "2026-11-04T13:00:00.000Z", startedAt: "2026-11-04T12:00:00.000Z" };

		expect(yield* listsSessions(owner)).toStrictEqual([
			{ ...started, id: "owner", lastActivityAt: "2026-11-04T12:02:00.000Z", user: { email: "owner@example.test", id: "owner", name: "owner" } },
			{
				expiresAt: "2026-11-04T13:01:00.000Z",
				id: "bob's phone",
				lastActivityAt: "2026-11-04T12:01:00.000Z",
				startedAt: "2026-11-04T12:01:00.000Z",
				user: bob,
			},
			{ ...started, id: "bob", lastActivityAt: "2026-11-04T12:00:00.000Z", user: bob },
		]);
	},
);

app.it(
	"page after page the owner sees each session once, although they are all of one moment and the shown one ends, and no expired one",
	[signedInAs({ alice: "member", bob: "member", carol: "member", dana: "member", owner: "owner" })],
	function* ({ expireStoredSessions, pagesThroughSessions, revokes }) {
		yield* expireStoredSessions("dana");

		const shown = yield* pagesThroughSessions(owner, (label) => (label === "owner" ? Effect.void : revokes(owner, label)));

		expect(shown.toSorted()).toStrictEqual(["alice", "bob", "carol", "owner"]);
	},
);

app.it(
	"when the owner ends bob's session on one device, that device is out and its open stream ends, and his phone stays signed in",
	[people, secondDevice("bob", "bob's phone")],
	function* ({ followsNotes, profile, recheckPasses, revokes, streamEndings }) {
		yield* followsNotes({ cookie: "bob" });

		yield* outcomes([
			["bob's laptop", () => revokes(owner, "bob"), "ended"],
			["a session that is gone", () => revokes(owner, "bob"), "failed with not found"],
			["bob's next request", () => profile({ cookie: "bob" }), UNAUTHORIZED],
			["his phone", () => profile({ cookie: "bob's phone" }), "bob's profile"],
		]);
		yield* recheckPasses();
		yield* outcomes([
			["his open stream", () => streamEndings(), { "the notes of a caller with cookie bob": UNAUTHORIZED }],
			["the owner's own session", () => revokes(owner, "owner"), "ended"],
			["the owner's next request", () => profile(owner), UNAUTHORIZED],
		]);
	},
);

app.it(
	"neither bob, who may not manage sessions, nor a stranger sees or ends one",
	[people, secondDevice("bob", "bob's phone")],
	function* ({ listsSessions, profile, revokes }) {
		const bob = { cookie: "bob" };
		yield* outcomes([
			["bob lists", () => listsSessions(bob), "failed with forbidden"],
			["bob ends his phone's", () => revokes(bob, "bob's phone"), "failed with forbidden"],
			["a stranger lists", () => listsSessions({}), UNAUTHORIZED],
			["a stranger ends the phone's", () => revokes({}, "bob's phone"), UNAUTHORIZED],
			["the phone", () => profile({ cookie: "bob's phone" }), "bob's profile"],
		]);
	},
);
