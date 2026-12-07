import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { applicationRateLimit, environment, memoryStorage, mount } from "#test/better-auth/mount.ts";

const TRACE_ID = "1234567890abcdef1234567890abcdef";

mount.it("while the provider fails, a visitor's auth request is answered as unavailable", [], function* ({ providerFails, request }) {
	expect(yield* request()).toBe("accepted");

	yield* providerFails();

	expect(yield* request()).toBe("unavailable");
});

mount.it("a provider failure is logged as an error inside the visitor's request trace", [], function* ({ errorLogs, providerFails, requestInTrace }) {
	yield* providerFails();

	yield* requestInTrace(TRACE_ID);

	expect(yield* errorLogs()).toStrictEqual([{ message: "Authentication provider failed", traceId: TRACE_ID }]);
});

mount.it(
	"the logged provider failure keeps its message but redacts the token, password and cookie",
	[],
	function* ({ loggedFailure, logsMentionProviderSecrets, providerFails, request }) {
		yield* providerFails();

		yield* request();

		yield* outcomes([
			[
				"logged failure",
				() => loggedFailure(),
				{ cause: "password=<redacted>", cookie: "<redacted>", message: "Authentication provider is down: token=<redacted>" },
			],
			["secrets anywhere in the logs", () => logsMentionProviderSecrets(), []],
		]);
	},
);

const untrustedPeers = { "a different trusted proxy address": { "TRUSTED_PROXY": "127.0.0.2" }, "no trusted proxy": {} };
const trustedPeers = {
	"the peer as trusted proxy": { "TRUSTED_PROXY": "127.0.0.1" },
	"the peer's range as trusted proxy": { "TRUSTED_PROXY": "127.0.0.0/8" },
};

for (const header of ["x-forwarded-for", "x-real-ip"]) {
	for (const [peer, trust] of Object.entries(untrustedPeers)) {
		mount.it(
			`with ${header} as client IP header and ${peer}, auth sees the connecting peer and none of the forwarded headers`,
			[environment({ "AUTH_CLIENT_IP_HEADER": header, ...trust })],
			function* ({ clientAuthSaw, forwardedHeadersAuthSaw, request }) {
				yield* request("alice");

				yield* outcomes([
					["client auth saw", () => clientAuthSaw(), "the connecting peer"],
					["forwarded headers auth saw", () => forwardedHeadersAuthSaw(), []],
				]);
			},
		);
	}
	for (const [peer, trust] of Object.entries(trustedPeers)) {
		mount.it(
			`with ${header} as client IP header and ${peer}, auth sees alice and the forwarded headers`,
			[environment({ "AUTH_CLIENT_IP_HEADER": header, ...trust })],
			function* ({ clientAuthSaw, forwardedHeadersAuthSaw, request }) {
				yield* request("alice");

				yield* outcomes([
					["client auth saw", () => clientAuthSaw(), "alice"],
					["forwarded headers auth saw", () => forwardedHeadersAuthSaw(), [...new Set(["x-forwarded-for", header])]],
				]);
			},
		);
	}
}

mount.it(
	"even when the app's own options switch rate limiting off, a third auth request within a minute is rate limited",
	[applicationRateLimit(false)],
	function* ({ request }) {
		yield* outcomes([
			["first attempt", () => request(), "accepted"],
			["second attempt", () => request(), "accepted"],
		]);

		expect(yield* request()).toBe("rate limited");
	},
);

mount.it(
	"AUTH_RATE_LIMIT_ENABLED=false lets a third auth request within a minute through even when the app's options enable rate limiting",
	[applicationRateLimit(true), environment({ "AUTH_RATE_LIMIT_ENABLED": "false" })],
	function* ({ request }) {
		yield* outcomes([
			["first attempt", () => request(), "accepted"],
			["second attempt", () => request(), "accepted"],
		]);

		expect(yield* request()).toBe("accepted");
	},
);

for (const header of ["x-forwarded-for", "x-real-ip"]) {
	mount.it(
		`behind a trusted proxy that names clients in ${header}, alice using up her allowance leaves bob's requests accepted`,
		[environment({ "AUTH_CLIENT_IP_HEADER": header, "TRUSTED_PROXY": "127.0.0.1" })],
		function* ({ request }) {
			yield* outcomes([
				["alice's first attempt", () => request("alice"), "accepted"],
				["alice's second attempt", () => request("alice"), "accepted"],
			]);

			yield* outcomes([
				["alice", () => request("alice"), "rate limited"],
				["bob", () => request("bob"), "accepted"],
			]);
		},
	);
}

for (const [storage, traits] of Object.entries({ "default storage": [], "explicit memory storage": [memoryStorage] })) {
	mount.it(
		`with ${storage}, a second auth host in the same process starts with its own rate-limit buckets`,
		traits,
		function* ({ request, requestSecondHost, startSecondHost }) {
			yield* outcomes([
				["first attempt", () => request(), "accepted"],
				["second attempt", () => request(), "accepted"],
			]);

			yield* startSecondHost();

			yield* outcomes([
				["first host", () => request(), "rate limited"],
				["second host", () => requestSecondHost(), "accepted"],
			]);
		},
	);
}

mount.it(
	"two auth mounts using the same host memory store share a visitor's budget",
	[],
	function* ({ request, requestSecondHost, startSecondMount }) {
		expect(yield* request()).toBe("accepted");

		yield* startSecondMount();

		yield* outcomes([
			["second mount uses the remaining attempt", () => requestSecondHost(), "accepted"],
			["first mount", () => request(), "rate limited"],
			["second mount", () => requestSecondHost(), "rate limited"],
		]);
	},
);

mount.it(
	"an application whose secret lives under another variable passes that Config and the host starts from it",
	[environment({ "SESSION_SECRET": "session-secret-story-value-with-32-characters" })],
	function* ({ startReadingSecretFrom }) {
		expect(yield* startReadingSecretFrom("SESSION_SECRET")).toBe("started");
	},
);

mount.it(
	"a host whose secret Config names a missing variable fails to start naming it, even with BETTER_AUTH_SECRET set",
	[environment({ "BETTER_AUTH_SECRET": "better-auth-secret-story-value-with-32-chars" })],
	function* ({ startReadingSecretFrom }) {
		expect(yield* startReadingSecretFrom("SESSION_SECRET")).toBe("failed naming SESSION_SECRET");
	},
);
