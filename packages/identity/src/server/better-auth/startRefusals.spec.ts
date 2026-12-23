import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { allowedList, githubEntries } from "#test/app/signInTraits.ts";
import { app } from "#test/app/story.ts";

const NOT_A_GITHUB_ID = /^config error: .*github:.*numeric GitHub account id.*digits only.*AUTH_ALLOWED_ACCOUNTS/u;
const UNDECLARED = /Default user role is not declared by the application: "(?:retired|Member)"/u;

app.it(
	"an app that is set up wrong does not start, and says which setting to correct",
	[allowedList(githubEntries("alice"))],
	function* ({ imageColumnIsMissing, startsWith }) {
		yield* outcomes([
			["set up right", () => startsWith({}), "started"],
			["no secret", () => startsWith({ env: { "BETTER_AUTH_SECRET": undefined } }), expect.stringMatching(/^config error: .*BETTER_AUTH_SECRET/u)],
			[
				"no public address in production",
				() => startsWith({ env: { "NODE_ENV": "production" } }),
				expect.stringMatching(/^config error: .*PUBLIC_URL/u),
			],
			[
				"a GitHub login on the list",
				() => startsWith({ env: { "AUTH_ALLOWED_ACCOUNTS": "github:1001,github:octocat" } }),
				expect.stringMatching(NOT_A_GITHUB_ID),
			],
			["no account id", () => startsWith({ env: { "AUTH_ALLOWED_ACCOUNTS": "github" } }), expect.stringMatching(NOT_A_GITHUB_ID)],
			[
				"a list of one comma",
				() => startsWith({ env: { "AUTH_ALLOWED_ACCOUNTS": "," } }),
				expect.stringMatching(/^config error: .*AUTH_ALLOWED_ACCOUNTS/u),
			],
			["an empty list", () => startsWith({ env: { "AUTH_ALLOWED_ACCOUNTS": "" } }), expect.stringMatching(/^config error: .*AUTH_ALLOWED_ACCOUNTS/u)],
			["a default role that is gone", () => startsWith({ defaultRole: "retired" }), expect.stringMatching(UNDECLARED)],
			["a default role in the wrong case", () => startsWith({ defaultRole: "Member" }), expect.stringMatching(UNDECLARED)],
			["every phone app", () => startsWith({ nativeOrigins: ["*"] }), expect.stringContaining('nativeOrigins names "*"')],
			[
				"a pattern of phone apps",
				() => startsWith({ nativeOrigins: ["https://*.example"] }),
				expect.stringContaining('nativeOrigins names "https://*.example"'),
			],
			[
				"a phone app with a path",
				() => startsWith({ nativeOrigins: ["capacitor://localhost/path"] }),
				expect.stringContaining('nativeOrigins names "capacitor://localhost/path"'),
			],
			["a file as phone app", () => startsWith({ nativeOrigins: ["file://"] }), expect.stringContaining('nativeOrigins names "file://"')],
			["an opaque phone app", () => startsWith({ nativeOrigins: ["null"] }), expect.stringContaining('nativeOrigins names "null"')],
		]);
		yield* imageColumnIsMissing();
		expect(yield* startsWith({ options: { advanced: { database: { validateSchema: true } } } })).toMatch(/^auth unavailable/u);
	},
);

app.it("in production a visitor who connects without a proxy causes no warning", [], function* ({ productionVisit }) {
	const visit = yield* productionVisit({ "PUBLIC_URL": "https://app.example" });

	expect(visit).toStrictEqual({ status: 200, warnings: [] });
});
