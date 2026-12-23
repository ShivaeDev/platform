import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { chosenUsername, seedsRole, signedInAs } from "#test/app/memberTraits.ts";
import { gitHubAnswers, githubEntries } from "#test/app/signInTraits.ts";
import { mappedApp } from "#test/app/story.ts";

mappedApp.it(
	"an app with its own table names, column names, uuids and usernames lists its people, changes their roles and lets nobody sign up as owner",
	[signedInAs({ alice: "member", bob: "member", owner: "owner" }), chosenUsername("alice", "AliceW")],
	function* ({ assigns, namesOf, opensEveryDoor, pagesThroughPeople, people, signUp, watchesPeople }) {
		const shown = yield* watchesPeople("bob");
		expect(yield* shown).toMatchObject({ role: "member" });

		yield* outcomes([
			["the last owner", () => assigns("owner", "member"), "failed with last role assigner"],
			["bob", () => assigns("bob", "accountant"), "assigned"],
			["the open pages", () => shown, { role: "accountant" }],
			["bob's doors", () => opensEveryDoor({ cookie: "bob" }), { books: "the books for bob", notes: "failed with forbidden" }],
			["dana signs up as owner", () => signUp("dana", { role: "owner" }), "signed up"],
			["the people", () => people(), ["alice is member and goes by AliceW", "bob is accountant", "dana is member", "owner is owner"]],
			["some names", () => namesOf("alice", "nobody"), ["alice", "nobody by that id"]],
		]);
		expect((yield* pagesThroughPeople(1)).flat().toSorted()).toStrictEqual(["alice", "bob", "dana", "owner"]);
	},
);

mappedApp.it(
	"an app with its own table and column names gives listed accounts their role at the start and at the first GitHub sign-in",
	[seedsRole("accountant", githubEntries("alice", "carol")), gitHubAnswers, signedInAs({ alice: "member", bob: "member", owner: "owner" })],
	function* ({ gitHubSignIn, people, startsWith }) {
		yield* outcomes([
			["the next start", () => startsWith({}), "started"],
			["carol, for the first time", () => gitHubSignIn("carol"), "signed in"],
			["the people", () => people(), ["alice is accountant", "bob is member", "carol is accountant", "owner is owner"]],
			[
				"a start that lists the last owner",
				() => startsWith({ env: { "AUTH_OPERATOR_ACCOUNTS": githubEntries("owner") } }),
				expect.stringMatching(/^last role assigner/u),
			],
		]);
	},
);

mappedApp.it(
	"an app with its own table and column names has its expired sessions swept",
	[signedInAs({ alice: "member", bob: "member" })],
	function* ({ sweeps, timePasses }) {
		yield* outcomes([
			["while they last", () => sweeps(), { announced: [], removed: 0 }],
			["an hour later", () => timePasses("1 hour").pipe(Effect.andThen(sweeps())), { announced: ["identity.sessions"], removed: 2 }],
		]);
	},
);

mappedApp.it(
	"the owner of an app with its own table and column names sees who is signed in and ends one session",
	[signedInAs({ bob: "member", owner: "owner" })],
	function* ({ listsSessions, profile, revokes }) {
		const owner = { cookie: "owner" };
		const times = { expiresAt: "2026-11-04T13:00:00.000Z", lastActivityAt: "2026-11-04T12:00:00.000Z", startedAt: "2026-11-04T12:00:00.000Z" };
		expect(yield* listsSessions(owner)).toContainEqual({ ...times, id: "bob", user: { email: "bob@example.test", id: "bob", name: "bob" } });
		yield* outcomes([
			["bob's session", () => revokes(owner, "bob"), "ended"],
			["bob's next request", () => profile({ cookie: "bob" }), "failed with unauthorized"],
			["the owner's", () => profile(owner), "owner's profile"],
		]);
	},
);
