import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { allowed, mintedSession, signInPolicy, withProviderAccounts } from "#test/sign-in-policy/story.ts";

signInPolicy.it(
	"an admitted identity-only request does not look up alice's provider accounts",
	[allowed("alice"), withProviderAccounts, mintedSession("alice")],
	function* ({ accountLookups, request }) {
		const answer = yield* request("alice");

		yield* outcomes([
			["account lookups", () => accountLookups(), 0],
			["alice's request", () => Effect.succeed(answer), "ok"],
		]);
	},
);

signInPolicy.it(
	"alice reads her linked GitHub account id through her session until she leaves the list, and bob, who is not on it, is refused at sign-in and at the account request",
	[allowed("alice", "carol"), withProviderAccounts, mintedSession("alice")],
	function* ({ providerAccounts, remove, signIn }) {
		yield* outcomes([
			["alice's accounts", () => providerAccounts("alice"), [{ accountId: "1001", providerId: "github" }]],
			["bob's sign-in", () => signIn("bob"), "refused"],
			["bob's accounts", () => providerAccounts("bob"), "failed with unauthorized"],
		]);

		yield* remove("alice");

		expect(yield* providerAccounts("alice")).toBe("failed with unauthorized");
	},
);
