import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_ID, PRIVATE_KEY } from "#test/appFixture.ts";
import { appGithub } from "#test/appGithub.ts";

const APP = { "GITHUB_APP_ID": APP_ID, "GITHUB_APP_PRIVATE_KEY": PRIVATE_KEY };

appGithub.it(
	"an App configured from GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY and GITHUB_APP_INSTALLATION_ID reads through installation 7",
	[],
	function* ({ readWithEnvironment, requests }) {
		yield* readWithEnvironment({ ...APP, "GITHUB_APP_INSTALLATION_ID": "7" });

		expect(yield* requests()).toStrictEqual([
			"POST /app/installations/7/access_tokens 201 with an App JWT",
			"GET /repos/acme/widgets/pulls/1 200 with installation token 1",
		]);
	},
);

appGithub.it(
	"an App configured without GITHUB_APP_INSTALLATION_ID reads itself with its App JWT",
	[],
	function* ({ readAppWithEnvironment, requests }) {
		yield* readAppWithEnvironment(APP);

		expect(yield* requests()).toStrictEqual(["GET /app 200 with an App JWT"]);
	},
);

for (const [variables, missing] of [
	[{ "GITHUB_APP_PRIVATE_KEY": PRIVATE_KEY }, "GITHUB_APP_ID"],
	[{ "GITHUB_APP_ID": APP_ID }, "GITHUB_APP_PRIVATE_KEY"],
	[{ ...APP, "GITHUB_APP_INSTALLATION_ID": "seven" }, "GITHUB_APP_INSTALLATION_ID"],
] as const) {
	appGithub.it(
		`an App whose ${missing} is missing or invalid fails as not configured before any request`,
		[],
		function* ({ readWithEnvironment, requests }) {
			yield* outcomes([
				["read", () => readWithEnvironment(variables), expect.stringMatching(new RegExp(`^not configured: .*${missing}`, "su"))],
				["requests", requests, []],
			]);
		},
	);
}

appGithub.it(
	"an App rejected for its GITHUB_APP_INSTALLATION_ID keeps its private key out of failures, logs and spans",
	[],
	function* ({ credentialsSeenIn, readWithEnvironment }) {
		yield* readWithEnvironment({ ...APP, "GITHUB_APP_INSTALLATION_ID": "seven" });

		expect(yield* credentialsSeenIn()).toStrictEqual({});
	},
);
