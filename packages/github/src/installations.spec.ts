import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { github } from "#test/github.ts";
import { answers, appClientBesideInstallations } from "#test/traits.ts";

const REPOSITORIES = "GET /installation/repositories";
const metadata = { permissions: { metadata: "read" } } as const;

github.it(
	"alice's and bob's installations each read with their own token, and a stored answer goes back only to its owner",
	[],
	function* ({ callsSent, readRepositories }) {
		yield* outcomes([
			["alice", () => readRepositories("alice"), ["alice's repository"]],
			["bob", () => readRepositories("bob"), ["bob's repository"]],
			["alice again", () => readRepositories("alice"), ["alice's repository"]],
			["bob again", () => readRepositories("bob"), ["bob's repository"]],
			[
				"requests",
				() => callsSent(),
				[
					`${REPOSITORIES} 200 with alice's token 1`,
					`${REPOSITORIES} 200 with bob's token 1`,
					`${REPOSITORIES} 304 with alice's token 1`,
					`${REPOSITORIES} 304 with bob's token 1`,
				],
			],
		]);
	},
);

github.it(
	"an application that also builds the App's own client still reads each installation with that installation's token",
	[appClientBesideInstallations],
	function* ({ callsSent, readRepositories }) {
		yield* readRepositories("alice");
		yield* readRepositories("bob");

		expect(yield* callsSent()).toStrictEqual([`${REPOSITORIES} 200 with alice's token 1`, `${REPOSITORIES} 200 with bob's token 1`]);
	},
);

github.it(
	"a client narrowed to metadata never uses the full token of the same installation, also after its own token is renewed",
	[],
	function* ({ callsSent, readRepositories, revoke }) {
		yield* readRepositories("alice");
		yield* readRepositories("alice", metadata);

		yield* revoke("alice");
		yield* readRepositories("alice", metadata);

		expect(yield* callsSent()).toStrictEqual([
			`${REPOSITORIES} 200 with alice's token 1`,
			`${REPOSITORIES} 200 with alice's token 2 for metadata:read`,
			`${REPOSITORIES} 401 with alice's token 2 for metadata:read`,
			`${REPOSITORIES} 304 with alice's token 3 for metadata:read`,
		]);
	},
);

const refusedOnce = answers("token", "a refusal", { body: { message: "Suspended" }, status: 403 });
const limitedOnce = answers("installedRepositories", "a limit of two minutes", { headers: { "retry-after": "120" }, status: 429 });

github.it(
	"a refused exchange and a spent limit in alice's installation leave bob reading",
	[refusedOnce, limitedOnce],
	function* ({ readRepositories }) {
		yield* outcomes([
			["alice's exchange", () => readRepositories("alice"), "token exchange refused with HTTP 403: Suspended"],
			["alice's read", () => readRepositories("alice"), "rate limited on core until 00:02:00"],
			["bob", () => readRepositories("bob"), ["bob's repository"]],
			["alice again", () => readRepositories("alice"), "rate limited on core until 00:02:00"],
		]);
	},
);
