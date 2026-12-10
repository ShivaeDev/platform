import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { mintedIntoVisitor, mintedSessions, mintedWithGitHub, signedIn } from "#test/better-auth/mintedSessions.ts";

mintedSessions.it(
	"alice starts signed in through the mounted host and its onSignIn role seed allows her protected request",
	[signedIn("alice")],
	function* ({ requestTools }) {
		const response = yield* requestTools("alice");

		expect(response).toStrictEqual({ body: "Admin tools for alice@minted.test", status: 200 });
	},
);

mintedSessions.it(
	"bob's minted session has the app's default role and cannot use the protected tools",
	[signedIn("bob")],
	function* ({ requestTools }) {
		const response = yield* requestTools("bob");

		expect(response).toMatchObject({ status: 403 });
	},
);

mintedSessions.it(
	"carol, minted with a linked GitHub account, passes the provider-account boundary and her token reads back through Better Auth",
	[mintedWithGitHub("carol")],
	function* ({ accessToken, linkedAccounts }) {
		yield* outcomes([
			["carol's linked accounts", () => linkedAccounts("carol"), [{ accountId: "carol-github", providerId: "github" }]],
			["carol's GitHub token", () => accessToken("carol", "github"), { accessToken: "carol-github-token", scopes: ["repo", "read:org"] }],
		]);
	},
);

mintedSessions.it(
	"dave's minted session, seeded into an HTTP visitor's cookie jar, is the session Better Auth reads from the visitor's requests",
	[mintedIntoVisitor("dave")],
	function* ({ sessionSeenBy }) {
		expect(yield* sessionSeenBy("dave")).toBe("signed in as dave@app.test");
	},
);
