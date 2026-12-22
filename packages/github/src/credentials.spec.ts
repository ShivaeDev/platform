import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { APP_VARIABLES, appClient, developer, INSTALLED_VARIABLES, script } from "#test/callers.ts";
import { credentials, PERSONAL_TOKENS } from "#test/fakeGitHub.ts";
import { github } from "#test/github.ts";
import { UNUSABLE_KEY } from "#test/secrets.ts";
import { answers, appRefusedWithItsJwt, calledBy } from "#test/traits.ts";

const ONE = { number: 1, title: "Pull request 1" };
const PULL = "/repos/acme/widgets/pulls/1";

github.it(
	"an App set up from its three variables reads a pull request with a token it got for a JWT that its own key signed, valid from a minute ago for ten minutes",
	[],
	function* ({ jwts, read, requests }) {
		expect(yield* read()).toStrictEqual(ONE);

		yield* outcomes([
			["requests", () => requests(), ["POST /app/installations/7/access_tokens 201 with the App's JWT", `GET ${PULL} 200 with alice's token 1`]],
			[
				"JWTs",
				() => jwts(),
				[{ algorithm: "RS256", expiresIn: 540, issuedAgo: 60, issuer: String(credentials.appId), signedBy: "the App's key", type: "JWT" }],
			],
		]);
	},
);

github.it("an App whose key its team converted to PKCS#8 reads as well", [], function* ({ readAs }) {
	const converted = appClient({ ...INSTALLED_VARIABLES, "GITHUB_APP_PRIVATE_KEY": credentials.convertedKey });

	expect(yield* readAs("an App with a converted key", converted)).toStrictEqual(ONE);
});

github.it(
	"twelve reads at once share one token, keep it until five minutes before it ends, and then share one new token",
	[],
	function* ({ readTogether, requests, timePasses }) {
		const exchange = "POST /app/installations/7/access_tokens 201 with the App's JWT";
		yield* readTogether(12);
		expect(yield* requests()).toStrictEqual([exchange, ...Array.from({ length: 12 }, () => `GET ${PULL} 200 with alice's token 1`)]);

		yield* timePasses("54 minutes");
		yield* readTogether(1);
		expect((yield* requests()).at(-1)).toBe(`GET ${PULL} 304 with alice's token 1`);

		yield* timePasses("1 minute");
		yield* readTogether(12);
		expect((yield* requests()).slice(-13)).toStrictEqual([exchange, ...Array.from({ length: 12 }, () => `GET ${PULL} 304 with alice's token 2`)]);
	},
);

github.it(
	"calls refused with a revoked token share one new token, and every kind of call is repeated with it",
	[],
	function* ({ call, callsSent, readTogether, revoke }) {
		yield* readTogether(3);

		yield* revoke("alice");
		yield* readTogether(3);
		expect((yield* callsSent()).slice(3).sort()).toStrictEqual([
			...Array.from({ length: 3 }, () => `GET ${PULL} 304 with alice's token 2`),
			...Array.from({ length: 3 }, () => `GET ${PULL} 401 with alice's token 1`),
		]);

		for (const [kind, request, status, token] of [
			["list", "GET /repos/acme/widgets/pulls", 200, 2],
			["write", "POST /repos/acme/widgets/issues", 201, 3],
			["graphql", "POST /graphql", 200, 4],
			["artifact", "GET /repos/acme/widgets/actions/artifacts/7/zip", 302, 5],
		] as const) {
			yield* revoke("alice");
			yield* call(kind);
			const [refused, repeated] = (yield* callsSent()).filter((sent) => sent.startsWith(`${request} `));
			expect([refused, repeated]).toStrictEqual([
				`${request} 401 with alice's token ${token}`,
				`${request} ${status} with alice's token ${token + 1}`,
			]);
		}
	},
);

const refusedTwice = answers("pull", "401 twice", { status: 401 }, { status: 401 });

github.it(
	"a call that GitHub refuses again with a new token fails as unauthorized and is not sent a third time",
	[refusedTwice],
	function* ({ callsSent, read }) {
		yield* outcomes([
			["read", () => read(), "unauthorized"],
			["requests", () => callsSent(), [`GET ${PULL} 401 with alice's token 1`, `GET ${PULL} 401 with alice's token 2`]],
		]);
	},
);

const appRefused = answers(
	"token",
	"401 and 403",
	{ body: { message: "Bad credentials" }, status: 401 },
	{ body: { message: "This installation has been suspended" }, status: 403 },
);

github.it(
	"an App that GitHub refuses says GitHub's reason, without the JWT that GitHub repeats back",
	[appRefused, appRefusedWithItsJwt],
	function* ({ read }) {
		yield* outcomes([
			["unknown App", () => read(), "token exchange refused with HTTP 401: Bad credentials"],
			["suspended", () => read(), "token exchange refused with HTTP 403: This installation has been suspended"],
			["echoed JWT", () => read(), "token exchange refused with HTTP 401: Bearer <redacted> <redacted>"],
		]);
	},
);

github.it(
	"an App with a missing setting or an unusable key does not start, names the variable, asks GitHub nothing and shows the key nowhere",
	[],
	function* ({ requests, secretsSeen, start }) {
		const { GITHUB_APP_ID: id, GITHUB_APP_PRIVATE_KEY: key } = APP_VARIABLES;
		yield* outcomes([
			["no App ID", () => start({ "GITHUB_APP_PRIVATE_KEY": key }), expect.stringMatching(/^not configured: .*GITHUB_APP_ID/su)],
			["no private key", () => start({ "GITHUB_APP_ID": id }), expect.stringMatching(/^not configured: .*GITHUB_APP_PRIVATE_KEY/su)],
			[
				"unusable key",
				() => start({ "GITHUB_APP_ID": id, "GITHUB_APP_PRIVATE_KEY": UNUSABLE_KEY }),
				expect.stringMatching(/^not configured: .*RSA private key.*GITHUB_APP_PRIVATE_KEY/su),
			],
			[
				"unusable installation",
				() => start({ ...INSTALLED_VARIABLES, "GITHUB_APP_INSTALLATION_ID": "alice" }),
				expect.stringMatching(/^not configured: .*GITHUB_APP_INSTALLATION_ID/su),
			],
			["requests", () => requests(), []],
			["secrets seen", () => secretsSeen(), []],
		]);
	},
);

github.it(
	"an App without an installation tells its own number, reads its own name and lists every page of its installations as itself",
	[calledBy("the App itself", appClient(APP_VARIABLES))],
	function* ({ appId, listInstallations, readApp, requests }) {
		yield* outcomes([
			["App number", () => appId(), credentials.appId],
			["App name", () => readApp(), "widgets-app"],
			["installations", () => listInstallations(), ["alice", "bob", "carol"]],
			[
				"requests",
				() => requests(),
				["GET /app 200 with the App's JWT", "GET /app/installations 200 with the App's JWT", "GET /app/installations?page=2 200 with the App's JWT"],
			],
		]);
	},
);

const { GH_TOKEN, GITHUB_TOKEN } = PERSONAL_TOKENS;

github.it(
	"a script reads with GH_TOKEN, else with GITHUB_TOKEN, else as a visitor, and sends a token GitHub refuses only once",
	[],
	function* ({ readAs, requests }) {
		yield* outcomes([
			["both tokens", () => readAs("a script with both tokens", script({ GH_TOKEN, GITHUB_TOKEN })), ONE],
			["GITHUB_TOKEN alone", () => readAs("a script with GITHUB_TOKEN", script({ GITHUB_TOKEN })), ONE],
			["no token", () => readAs("a script without a token", script({})), ONE],
			["an old token", () => readAs("a script with an old token", script({ "GH_TOKEN": "revoked" })), "unauthorized"],
			[
				"requests",
				() => requests(),
				[
					`GET ${PULL} 200 with GH_TOKEN`,
					`GET ${PULL} 200 with GITHUB_TOKEN`,
					`GET ${PULL} 200 with no credential`,
					`GET ${PULL} 401 with an unknown token`,
				],
			],
		]);
	},
);

github.it(
	"a developer reads with GH_TOKEN, else with their gh login, and a signed-out or missing gh is told apart",
	[],
	function* ({ readAs, requests }) {
		yield* outcomes([
			["token and login", () => readAs("a developer with GH_TOKEN and a login", developer("signed in", { GH_TOKEN })), ONE],
			["login", () => readAs("a developer signed in to gh", developer("signed in")), ONE],
			["signed out", () => readAs("a developer signed out of gh", developer("signed out")), "authentication refused failed"],
			["no gh", () => readAs("a developer without gh", developer("missing")), "authentication command failed"],
			["requests", () => requests(), [`GET ${PULL} 200 with GH_TOKEN`, `GET ${PULL} 200 with gh login`]],
		]);
	},
);
