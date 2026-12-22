import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { allowed, signInPolicy } from "#test/sign-in-policy/story.ts";

signInPolicy.it(
	"a list that names a GitHub login, leaves out the account id or is empty stops the application at its next startup and says what is wrong",
	[allowed("alice")],
	function* ({ configureAccounts, restart }) {
		const startups: string[] = [];
		for (const entries of ["github:1001,github:octocat", "github", ""]) {
			yield* configureAccounts(entries);
			startups.push(yield* restart());
		}

		expect(startups).toStrictEqual([
			expect.stringMatching(/^refused to start: .*github:octocat.*numeric GitHub account id.*digits only.*AUTH_ALLOWED_ACCOUNTS/u),
			expect.stringMatching(/^refused to start: .*github:.*numeric GitHub account id.*digits only.*AUTH_ALLOWED_ACCOUNTS/u),
			expect.stringMatching(/^refused to start: .*AUTH_ALLOWED_ACCOUNTS/u),
		]);
	},
);

signInPolicy.it(
	"a list with spaces around its entries and another provider's own kind of id starts, and alice on it signs in",
	[allowed("bob")],
	function* ({ configureAccounts, request, restart, signIn }) {
		yield* configureAccounts(" github : 1001 , custom-provider:opaque:account-id ");

		yield* outcomes([
			["startup", () => restart(), "started"],
			["alice's sign-in", () => signIn("alice"), "signed in"],
			["alice's next request", () => request("alice"), "ok"],
		]);
	},
);
