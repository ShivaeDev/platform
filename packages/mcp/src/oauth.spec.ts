import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { mcp, phoneAppMcp } from "#test/mcp.ts";
import { clientsRunAt, holdsToken, jwksUnavailable, jwksUnreachable, REFUSED_TOKENS, signedIn } from "#test/traits.ts";

mcp.it(
	"alice's client authenticates with a lowercase bearer scheme and whoami answers alice",
	[signedIn("alice", "user"), holdsToken("alice")],
	function* ({ call, connects }) {
		yield* connects("alice", "bearer");

		expect(yield* call("alice", "whoami")).toStrictEqual({ answered: "alice" });
	},
);

mcp.it(
	"an unreachable JWKS endpoint answers 503 without an OAuth restart challenge",
	[signedIn("alice", "user"), holdsToken("alice"), jwksUnreachable],
	function* ({ connects, oauthChallenge }) {
		const answer = yield* connects("alice");

		expect(answer).toBe("auth unavailable");
		expect(yield* oauthChallenge()).toBe("no challenge");
	},
);

mcp.it(
	"alice's client, authorized by alice through OAuth, connects with its token and whoami answers it with alice",
	[signedIn("alice", "user")],
	function* ({ authorizes, call, connects, consents, exchangesCode, registersClient }) {
		yield* registersClient("alice");
		yield* authorizes("alice");
		yield* consents("alice");
		yield* exchangesCode("alice");
		yield* connects("alice");

		expect(yield* call("alice", "whoami")).toStrictEqual({ answered: "alice" });
	},
);

phoneAppMcp.it(
	"a client from another origin still registers, gets its token and connects once the application also has a phone app",
	[signedIn("alice", "user"), clientsRunAt("app://desktop-client")],
	function* ({ authorizes, call, connects, consents, exchangesCode, registersClient }) {
		yield* registersClient("alice");
		yield* authorizes("alice");
		yield* consents("alice");
		yield* exchangesCode("alice");
		yield* connects("alice");

		expect(yield* call("alice", "whoami")).toStrictEqual({ answered: "alice" });
	},
);

phoneAppMcp.it(
	"a client from another origin that has a secret still exchanges its code once the application also has a phone app",
	[signedIn("alice", "user"), clientsRunAt("app://desktop-client")],
	function* ({ authorizes, call, connects, consents, exchangesCode, registersClientWithSecret }) {
		yield* registersClientWithSecret("alice");
		yield* authorizes("alice");
		yield* consents("alice");
		yield* exchangesCode("alice");
		yield* connects("alice");

		expect(yield* call("alice", "whoami")).toStrictEqual({ answered: "alice" });
	},
);

mcp.it(
	"interleaved OAuth flows keep alice's desktop and bob's laptop tokens attached to their own callers",
	[signedIn("alice", "user"), signedIn("bob", "user")],
	function* ({ authorizes, call, connects, consents, exchangesCode, registersClient }) {
		yield* registersClient("desktop");
		yield* authorizes("alice", "desktop");
		yield* registersClient("laptop");
		yield* authorizes("bob", "laptop");
		yield* consents("alice", "desktop");
		yield* consents("bob", "laptop");
		yield* exchangesCode("laptop");
		yield* exchangesCode("desktop");
		yield* connects("desktop");
		yield* connects("laptop");

		yield* outcomes([
			["alice's desktop", () => call("desktop", "whoami"), { answered: "alice" }],
			["bob's laptop", () => call("laptop", "whoami"), { answered: "bob" }],
		]);
	},
);

mcp.it(
	"a client without a token is refused as unauthorized and pointed to the resource metadata at /.well-known/oauth-protected-resource/mcp",
	[],
	function* ({ connectsWithoutToken, lastRefusal }) {
		yield* connectsWithoutToken();

		expect(yield* lastRefusal()).toBe("unauthorized, pointed to the resource metadata at /.well-known/oauth-protected-resource/mcp");
	},
);

mcp.it(
	"the resource metadata names /mcp as the resource, /api/auth as its authorization server and mcp as its scope",
	[],
	function* ({ resourceMetadata }) {
		expect(yield* resourceMetadata()).toStrictEqual({ authorizationServers: ["/api/auth"], resource: "/mcp", scopes: ["mcp"] });
	},
);

mcp.it(
	"the authorization server the resource metadata names publishes /api/auth/oauth2/token as its token endpoint",
	[],
	function* ({ tokenEndpointOfItsAuthorizationServer }) {
		expect(yield* tokenEndpointOfItsAuthorizationServer()).toBe("/api/auth/oauth2/token");
	},
);

for (const kind of REFUSED_TOKENS) {
	mcp.it(
		`alice's client holding an access token ${kind} is refused as unauthorized`,
		[signedIn("alice", "user"), holdsToken("alice", kind)],
		function* ({ connects }) {
			expect(yield* connects("alice")).toBe("unauthorized");
		},
	);
}

mcp.it(
	"a JWKS outage answers 503 without an OAuth restart challenge and logs the failure with secrets redacted",
	[signedIn("alice", "user"), holdsToken("alice"), jwksUnavailable],
	function* ({ bearerFailureLogs, connects, oauthChallenge }) {
		const answer = yield* connects("alice");

		expect(answer).toBe("auth unavailable");
		yield* outcomes([
			["OAuth restart challenge", () => oauthChallenge(), "no challenge"],
			[
				"recorded bearer failure",
				() => bearerFailureLogs(),
				[["MCP authentication verification failed", expect.objectContaining({ message: "Jwks failed: JWKS unavailable token=<redacted>" })]],
			],
		]);
	},
);
