import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { encryptsTokens, mintedFromDeclaration, mintedThroughApp, seedsRole } from "#test/app/memberTraits.ts";
import { githubEntries } from "#test/app/signInTraits.ts";
import { app } from "#test/app/story.ts";

app.it(
	"a member that a story mints is a member like any other: with the app's role seed, its default role, a GitHub token it can use and a cookie that a browser carries",
	[seedsRole("accountant", githubEntries("alice")), encryptsTokens, mintedThroughApp("alice", "bob"), mintedFromDeclaration("carol")],
	function* ({ accountReads, mintedVisitor, opensEveryDoor, people, providerToken }) {
		const linked = [{ accountId: "1003", providerId: "github" }];
		yield* outcomes([
			["the people", () => people(), ["alice is accountant", "bob is member", "carol is member"]],
			["alice", () => opensEveryDoor({ cookie: "alice" }), { books: "the books for alice" }],
			["bob", () => opensEveryDoor({ cookie: "bob" }), { books: "failed with forbidden", notes: "the notes for bob" }],
			["carol's accounts", () => accountReads({ cookie: "carol" }), [linked, linked, linked]],
			["carol's token", () => providerToken("carol"), { accessToken: "carol-github-token", scopes: ["repo", "read:org"] }],
			["dana, in a browser's cookie jar", () => mintedVisitor("dana"), "dana@app.test"],
		]);
	},
);
