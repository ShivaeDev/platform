import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { githubInstallations } from "#test/githubInstallations.ts";

githubInstallations.it(
	"a token exchange for unknown installation 99 fails with GitHub's 404 Not Found and is recorded as not found",
	[],
	function* ({ readAs, tokenRequests }) {
		const read = yield* readAs(99);

		expect(read).toBe("GitHub refused the App request with HTTP 404: Not Found");
		expect(yield* tokenRequests()).toStrictEqual([{ installationId: 99, outcome: "not found" }]);
	},
);

githubInstallations.it(
	"a token exchange for suspended installation 8 fails with GitHub's 403 suspension message and is recorded as suspended",
	[],
	function* ({ readAs, tokenRequests }) {
		const read = yield* readAs(8);

		expect(read).toBe("GitHub refused the App request with HTTP 403: This installation has been suspended");
		expect(yield* tokenRequests()).toStrictEqual([{ installationId: 8, outcome: "suspended" }]);
	},
);

githubInstallations.it(
	"suspending installation 7 refuses its token exchanges until the suspension is lifted",
	[],
	function* ({ readAs, suspend, unsuspend }) {
		yield* suspend(7);
		expect(yield* readAs(7)).toBe("GitHub refused the App request with HTTP 403: This installation has been suspended");

		yield* unsuspend(7);

		expect(yield* readAs(7)).toBe("read as installation 7");
	},
);

githubInstallations.it(
	"the token requests record the permissions, repository names and repository IDs each exchange asked for",
	[],
	function* ({ readWithScope, tokenRequests }) {
		yield* readWithScope("issue writer on repository 42");
		yield* readWithScope("widgets reader");

		expect(yield* tokenRequests()).toStrictEqual([
			{ installationId: 7, outcome: "issued", permissions: { issues: "write", metadata: "read" }, repositoryIds: [42] },
			{ installationId: 7, outcome: "issued", permissions: { contents: "read" }, repositories: ["widgets"] },
		]);
	},
);

githubInstallations.it(
	"a ten-minute token lifetime makes the client exchange a new token once five minutes remain",
	[],
	function* ({ minutesPass, readAs, tokenRequests }) {
		yield* readAs(7);
		yield* minutesPass(4);
		yield* readAs(7);
		expect(yield* tokenRequests()).toStrictEqual([{ installationId: 7, outcome: "issued" }]);

		yield* minutesPass(2);
		yield* readAs(7);

		expect(yield* tokenRequests()).toStrictEqual([
			{ installationId: 7, outcome: "issued" },
			{ installationId: 7, outcome: "issued" },
		]);
	},
);

githubInstallations.it("a successful token exchange answers 201 Created, as GitHub does", [], function* ({ exchangeStatuses, readAs }) {
	yield* readAs(7);

	expect(yield* exchangeStatuses()).toStrictEqual([201]);
});

githubInstallations.it(
	"a revoked installation token answers 401, and the client exchanges a new token and repeats the read",
	[],
	function* ({ readAs, repositoryReads, revoke }) {
		yield* readAs(7);
		yield* revoke(7);

		const read = yield* readAs(7);

		yield* outcomes([
			["the read after the revocation", () => Effect.succeed(read), "read as installation 7"],
			["the repository reads", repositoryReads, ["installation token 1: 200", "installation token 1: 401", "installation token 2: 200"]],
		]);
	},
);

githubInstallations.it(
	"a token lifetime changed during the story applies to the tokens minted after it",
	[],
	function* ({ exchangeStatuses, minutesPass, readWithScope, setTokenLifetime }) {
		yield* readWithScope("widgets reader");
		yield* setTokenLifetime(60);
		yield* minutesPass(6);
		yield* readWithScope("widgets reader");
		expect(yield* exchangeStatuses()).toStrictEqual([201, 201]);

		yield* minutesPass(30);
		yield* readWithScope("widgets reader");

		expect(yield* exchangeStatuses()).toStrictEqual([201, 201]);
	},
);

githubInstallations.it(
	"an installation token answers 401 once its ten-minute lifetime has passed, as GitHub does",
	[],
	function* ({ minutesPass, readAs, replaysFirstToken }) {
		yield* readAs(7);
		yield* minutesPass(9);
		expect(yield* replaysFirstToken()).toBe(HttpStatus.fromLiteral("OK"));

		yield* minutesPass(1);

		expect(yield* replaysFirstToken()).toBe(HttpStatus.fromLiteral("Unauthorized"));
	},
);

githubInstallations.it(
	"a request reports the permissions, repository names and repository IDs of the exchange that issued its token",
	[],
	function* ({ scopeAs }) {
		yield* outcomes([
			["issue writer", () => scopeAs("issue writer on repository 42"), { permissions: { issues: "write", metadata: "read" }, repositoryIds: [42] }],
			["widgets reader", () => scopeAs("widgets reader"), { permissions: { contents: "read" }, repositories: ["widgets"] }],
		]);
	},
);

githubInstallations.it("a request whose token GitHub revoked has no scope", [], function* ({ readAs, replayedTokenScope, revoke }) {
	yield* readAs(7);
	yield* revoke(7);

	expect(yield* replayedTokenScope()).toBe("no live token");
});
