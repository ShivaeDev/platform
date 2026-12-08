import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_ID, INVALID_PRIVATE_KEY, PRIVATE_KEY } from "#test/appFixture.ts";
import { appGithub } from "#test/appGithub.ts";

const APP = { "GITHUB_APP_ID": String(APP_ID), "GITHUB_APP_PRIVATE_KEY": PRIVATE_KEY };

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

for (const [variables, missing, problem] of [
	[{ "GITHUB_APP_PRIVATE_KEY": PRIVATE_KEY }, "GITHUB_APP_ID", "missing"],
	[{ "GITHUB_APP_ID": String(APP_ID) }, "GITHUB_APP_PRIVATE_KEY", "missing"],
	[{ ...APP, "GITHUB_APP_ID": "tally-app" }, "GITHUB_APP_ID", "not a number"],
	[{ ...APP, "GITHUB_APP_ID": "0" }, "GITHUB_APP_ID", "zero"],
	[{ ...APP, "GITHUB_APP_ID": "-123456" }, "GITHUB_APP_ID", "negative"],
	[{ ...APP, "GITHUB_APP_INSTALLATION_ID": "seven" }, "GITHUB_APP_INSTALLATION_ID", "not a number"],
	[{ ...APP, "GITHUB_APP_INSTALLATION_ID": "0" }, "GITHUB_APP_INSTALLATION_ID", "zero"],
	[{ ...APP, "GITHUB_APP_INSTALLATION_ID": "-7" }, "GITHUB_APP_INSTALLATION_ID", "negative"],
	[{ ...APP, "GITHUB_APP_PRIVATE_KEY": INVALID_PRIVATE_KEY }, "GITHUB_APP_PRIVATE_KEY", "not an RSA private key"],
] as const) {
	appGithub.it(`an App whose ${missing} is ${problem} fails as not configured before any request`, [], function* ({ readWithEnvironment, requests }) {
		yield* outcomes([
			["read", () => readWithEnvironment(variables), expect.stringMatching(new RegExp(`^not configured: .*${missing}`, "su"))],
			["requests", requests, []],
		]);
	});
}

appGithub.it(
	"an App Layer builds with the App's key but refuses a GITHUB_APP_PRIVATE_KEY that is not an RSA private key as not configured, before any request",
	[],
	function* ({ buildAppWithEnvironment, requests }) {
		yield* outcomes([
			["the App's key", () => buildAppWithEnvironment(APP), "built"],
			[
				"an unusable key",
				() => buildAppWithEnvironment({ ...APP, "GITHUB_APP_PRIVATE_KEY": INVALID_PRIVATE_KEY }),
				expect.stringMatching(/^not configured: .*RSA private key.*GITHUB_APP_PRIVATE_KEY/su),
			],
			["requests", requests, []],
		]);
	},
);

appGithub.it(
	"an App Layer refused for its GITHUB_APP_PRIVATE_KEY keeps that key out of failures, logs and spans",
	[],
	function* ({ buildAppWithEnvironment, credentialsSeenIn }) {
		yield* buildAppWithEnvironment({ ...APP, "GITHUB_APP_PRIVATE_KEY": INVALID_PRIVATE_KEY });

		expect(yield* credentialsSeenIn()).toStrictEqual({});
	},
);

appGithub.it("an App configured from GITHUB_APP_ID reports that App ID as a number", [], function* ({ appIdFromEnvironment, requests }) {
	yield* outcomes([
		["App ID", () => appIdFromEnvironment(APP), APP_ID],
		["requests", requests, []],
	]);
});

appGithub.it(
	"an App rejected for its GITHUB_APP_INSTALLATION_ID keeps its private key out of failures, logs and spans",
	[],
	function* ({ credentialsSeenIn, readWithEnvironment }) {
		yield* readWithEnvironment({ ...APP, "GITHUB_APP_INSTALLATION_ID": "seven" });

		expect(yield* credentialsSeenIn()).toStrictEqual({});
	},
);
