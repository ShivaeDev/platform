import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { rolesGivenElsewhere, signedInAs } from "#test/app/memberTraits.ts";
import { app } from "#test/app/story.ts";

const LAST = "failed with last role assigner";
const everyone = signedInAs({ alice: "member", bob: "member", owner: "owner" });

app.it(
	"a change of bob's role reaches the people list and every page that shows him, and a refused change alters nothing",
	[everyone],
	function* ({ assigns, people, roleOf, watchesPeople }) {
		const shown = yield* watchesPeople("bob");
		expect(yield* shown).toMatchObject({ role: "member" });

		yield* outcomes([
			["bob", () => assigns("bob", "deputy"), "assigned"],
			["the open pages", () => shown, { people: ["alice is member", "bob is deputy", "owner is owner"], role: "deputy" }],
			["bob, once more", () => assigns("bob", "deputy"), "unchanged"],
			["a role that the app does not know", () => assigns("bob", "emperor"), "failed with auth unavailable"],
			["somebody unknown", () => assigns("nobody", "member"), "failed with not found"],
			["the role of somebody unknown", () => roleOf("nobody"), "failed with not found"],
			["the people", () => people(), ["alice is member", "bob is deputy", "owner is owner"]],
		]);
	},
);

app.it(
	"a role change in the app's own transaction is announced when that commits, and is undone without a word when it rolls back",
	[everyone],
	function* ({ assignsInTransaction, roleOf }) {
		yield* outcomes([
			[
				"rolled back",
				() => assignsInTransaction("bob", "deputy", "rolls back"),
				{ announced: [], answer: "failed with the app's other work failed" },
			],
			["bob", () => roleOf("bob"), "member"],
			[
				"committed",
				() => assignsInTransaction("bob", "deputy", "commits"),
				{ announced: ["identity.users:bob", "identity.users", "identity.roles:bob", "identity.roles"], answer: "assigned" },
			],
			["bob, afterwards", () => roleOf("bob"), "deputy"],
		]);
	},
);

app.it(
	"the last person who assigns roles keeps that role, whoever asks, until somebody else has one",
	[everyone],
	function* ({ assigns, becomes, people }) {
		yield* outcomes([
			["in the people list", () => assigns("owner", "member"), LAST],
			["by an operator's script", () => becomes("owner", "guest"), LAST],
			["by an operator's script, for bob", () => becomes("bob", "deputy"), "assigned"],
			["in the people list, beside a deputy", () => assigns("owner", "member"), "assigned"],
			["the people", () => people(), ["alice is member", "bob is deputy", "owner is member"]],
		]);
	},
);

app.it(
	"in an app where no role assigns roles, owners can be deleted until one is left, and that one stays",
	[rolesGivenElsewhere, signedInAs({ alice: "owner", bob: "member", owner: "owner" })],
	function* ({ people, removes }) {
		yield* outcomes([
			["alice, beside the other owner", () => removes("alice"), "deleted"],
			["the last owner", () => removes("owner"), LAST],
			["bob, who may delete nobody", () => removes("bob"), "deleted"],
			["the people", () => people(), ["owner is owner"]],
		]);
	},
);

app.it(
	"when a deputy is demoted before the owner's own demotion is committed, the deputy waits for it and stays",
	[signedInAs({ bob: "deputy", owner: "owner" })],
	function* ({ assignsWhile, becomes, people }) {
		yield* outcomes([
			["the changes", () => assignsWhile("owner", "member", becomes("bob", "member")), { other: LAST, owner: "assigned" }],
			["the people", () => people(), ["bob is deputy", "owner is member"]],
		]);
	},
);

app.it(
	"the people list comes in pages that end with the last person, and it names whom the app asks for",
	[everyone, signedInAs({ carol: "guest" })],
	function* ({ namesOf, pagesThroughPeople }) {
		const pages = yield* pagesThroughPeople(3);
		const exact = yield* pagesThroughPeople(2);
		yield* outcomes([
			["pages of three", pages.map((page) => page.length), [3, 1]],
			["everyone, once", pages.flat().toSorted(), ["alice", "bob", "carol", "owner"]],
			["an exact last page", exact.map((page) => page.length), [2, 2]],
			["the names of some", () => namesOf("carol", "alice", "alice", "nobody"), ["carol", "alice", "alice", "nobody by that id"]],
			["the names of none", () => namesOf(), []],
		]);
	},
);
