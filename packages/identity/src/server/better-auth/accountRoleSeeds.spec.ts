import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { seedsRole, signedInAs } from "#test/app/memberTraits.ts";
import { gitHubAnswers, githubEntries } from "#test/app/signInTraits.ts";
import { app, signedIn } from "#test/app/story.ts";

app.it(
	"a listed account gets its role at the first GitHub sign-in, and an unlisted one gets the default role",
	[seedsRole("accountant", " github : 1003 "), gitHubAnswers],
	function* ({ gitHubSignIn, people }) {
		yield* outcomes([
			["carol, who is listed", () => gitHubSignIn("carol"), "signed in"],
			["dana, who is not", () => gitHubSignIn("dana"), "signed in"],
			["the people", () => people(), ["carol is accountant", "dana is member"]],
		]);
	},
);

app.it(
	"a start gives a listed member the role and shows it on every open page, a start without the entry leaves it, and a list that names nobody here changes nothing",
	[seedsRole("accountant", ""), signedIn("alice", "bob")],
	function* ({ people, startsWith, watchesPeople }) {
		const shown = yield* watchesPeople("alice");
		const members = ["alice is member", "bob is member"];
		expect(yield* shown).toMatchObject({ role: "member" });
		for (const entries of [undefined, "", "github:9999", "gitlab:1001"]) {
			expect(yield* startsWith({ env: { "AUTH_OPERATOR_ACCOUNTS": entries } })).toBe("started");
		}
		yield* outcomes([
			["the people, while the list names nobody here", () => people(), members],
			["alice is listed", () => startsWith({ env: { "AUTH_OPERATOR_ACCOUNTS": githubEntries("alice") } }), "started"],
			["the open pages", () => shown, { people: ["alice is accountant", "bob is member"], role: "accountant" }],
			["alice is taken off the list", () => startsWith({ env: { "AUTH_OPERATOR_ACCOUNTS": "" } }), "started"],
			["the people", () => people(), ["alice is accountant", "bob is member"]],
			[
				"a GitHub login on the list",
				() => startsWith({ env: { "AUTH_OPERATOR_ACCOUNTS": "github:octocat" } }),
				expect.stringMatching(/^config error: .*github:octocat.*AUTH_OPERATOR_ACCOUNTS/u),
			],
		]);
	},
);

app.it(
	"a list that would take the last owner's role away stops the start, and the owner stays",
	[seedsRole("accountant", ""), signedInAs({ owner: "owner" })],
	function* ({ people, startsWith }) {
		yield* outcomes([
			["the start", () => startsWith({ env: { "AUTH_OPERATOR_ACCOUNTS": githubEntries("owner") } }), expect.stringMatching(/^last role assigner/u)],
			["the people", () => people(), ["owner is owner"]],
		]);
	},
);
