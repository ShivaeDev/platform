import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { connected, developmentStory, mcpStory, signedIn } from "#test/mcpStory.ts";
import { startStory } from "#test/startStory.ts";

const SIGN_IN = "unauthorized, sign in through /.well-known/oauth-protected-resource/mcp";

mcpStory.it(
	"Alice connects Claude from nothing but the address, and it reads the app's instructions and acts as her",
	[],
	function* ({ asksMcp, calls, connects, documents, instructions }) {
		yield* connects("Alice");

		yield* outcomes([
			["who Claude acts as", () => calls("Alice", "whoami"), "Alice"],
			["what the app tells it", () => instructions("Alice"), "Call whoami before any other tool."],
			["a client that writes bearer in lower case", () => asksMcp({ scheme: "bearer", token: "Alice" }), "Alice"],
			[
				"whether a cache may keep what led it to the sign-in",
				() => documents("Alice"),
				{ "authorization server": "no-store", "protected resource": "no-store", refusal: "no-store" },
			],
		]);
	},
);

developmentStory.it(
	"in development an app without a public address starts, and Alice connects Claude to its dev server",
	[],
	function* ({ calls, connects }) {
		yield* connects("Alice");

		yield* outcomes([["who Claude acts as", () => calls("Alice", "whoami"), "Alice"]]);
	},
);

mcpStory.it("a desktop client that names its own origin and has a secret signs in as Alice", [], function* ({ calls, connects }) {
	yield* connects("Alice", "Alice's desktop app", { origin: "app://desktop-client", secret: true });

	yield* outcomes([["who it acts as", () => calls("Alice's desktop app", "whoami"), "Alice"]]);
});

mcpStory.it(
	"nobody gets in without a good token: each is sent to sign in, and the log names the claim that is wrong and nothing else",
	[connected("Alice"), connected("Alice", "Alice's tablet")],
	function* ({ asksMcp, asksWithBadToken }) {
		yield* outcomes([
			["no token", () => asksMcp({}), SIGN_IN],
			["one random word", () => asksWithBadToken("of one random word"), { answer: SIGN_IN, logged: [] }],
			["three random parts", () => asksWithBadToken("made of three random parts"), { answer: SIGN_IN, logged: [] }],
			["altered", () => asksWithBadToken("altered"), { answer: SIGN_IN, logged: [] }],
			["signed by a stranger", () => asksWithBadToken("signed by a stranger"), { answer: SIGN_IN, logged: [] }],
			["for the grant of her tablet", () => asksWithBadToken("for the grant of her tablet"), { answer: SIGN_IN, logged: [] }],
		]);
		yield* outcomes(
			(
				[
					["expired", "exp"],
					["for another app", "aud"],
					["from another issuer", "iss"],
					["without the mcp scope", "scope"],
					["without a user", "sub"],
					["without a client", "client_id"],
					["without a grant", "grant_id"],
					["bound to a key", "cnf"],
				] as const
			).map(([kind, claim]) => [
				kind,
				() => asksWithBadToken(kind),
				{ answer: SIGN_IN, logged: [`MCP access token has a missing or invalid ${claim} claim`] },
			]),
		);
		yield* outcomes([["her own token still", () => asksMcp({ token: "Alice" }), "Alice"]]);
	},
);

mcpStory.it(
	"Alice's browser and her Claude stay apart: neither is let in with what the other holds",
	[connected("Alice")],
	function* ({ asksApp, asksMcp }) {
		yield* outcomes([
			["the app, asked by her browser", () => asksApp({ cookie: "Alice" }), "Alice"],
			["the app, asked with Claude's token", () => asksApp({ token: "Alice" }), "unauthorized"],
			["MCP, asked by her browser", () => asksMcp({ cookie: "Alice" }), SIGN_IN],
			["MCP, asked with the token and her cookie", () => asksMcp({ cookie: "Alice", token: "Alice" }), SIGN_IN],
			["MCP, asked with the token by a page from elsewhere", () => asksMcp({ page: "elsewhere", token: "Alice" }), "forbidden"],
			["MCP, asked with the token by a page of the app itself", () => asksMcp({ page: "of the app", token: "Alice" }), "forbidden"],
		]);
	},
);

mcpStory.it(
	"while the app cannot check Alice's token, Claude is told to come back and not to sign in again",
	[signedIn("Alice")],
	function* ({ asksMcp, breaks, errors }) {
		yield* breaks("the signing keys cannot be read");
		yield* outcomes([["no signing keys", () => asksMcp({ token: "Alice" }), "unavailable"]]);
		yield* breaks("the list of admitted accounts cannot be read");
		yield* outcomes([
			["no list of admitted accounts", () => asksMcp({ token: "Alice" }), "unavailable"],
			["the log, without the secrets", () => errors(), ["PgConnection: Query failed", "cannot read the accounts, token=<redacted>"]],
		]);
	},
);

mcpStory.it(
	"Alice's Claude is shut out while she is banned or not admitted and comes back with the same token; once her account is removed it stays out, and Bob's goes on",
	[connected("Alice"), connected("Bob")],
	function* ({ account, admits, calls, timePasses }) {
		yield* account("Alice", "Ada bans them for ten minutes");
		yield* outcomes([["banned for ten minutes", () => calls("Alice", "whoami"), SIGN_IN]]);
		yield* timePasses("11 minutes");
		yield* outcomes([["after ten minutes", () => calls("Alice", "whoami"), "Alice"]]);

		yield* account("Alice", "Ada bans them for good");
		yield* outcomes([["banned for good", () => calls("Alice", "whoami"), SIGN_IN]]);
		yield* account("Alice", "Ada lifts the ban");

		yield* admits("Alice", false);
		yield* outcomes([["no longer admitted", () => calls("Alice", "whoami"), SIGN_IN]]);
		yield* admits("Alice", true);
		yield* outcomes([["admitted again", () => calls("Alice", "whoami"), "Alice"]]);

		yield* account("Alice", "Ada removes the account");
		yield* outcomes([
			["account removed", () => calls("Alice", "whoami"), SIGN_IN],
			["Bob", () => calls("Bob", "whoami"), "Bob"],
		]);
	},
);

mcpStory.it(
	"Alice disconnects Claude: it can neither ask nor renew, her tablet and Bob go on, and connecting again does not revive the old token",
	[connected("Alice", "Alice", { offline: true }), connected("Alice", "Alice's tablet"), connected("Bob")],
	function* ({ calls, connectsAgain, disconnects, listsClients, renews }) {
		const client = { name: "Story client", scopes: ["mcp"] };
		const tablet = { ...client, device: "Alice's tablet" } as const;
		yield* disconnects("Bob", "Alice");
		yield* outcomes([
			[
				"Alice's list, after Bob tried to disconnect her Claude",
				() => listsClients("Alice"),
				[{ device: "Alice", name: "Story client", scopes: ["mcp", "offline_access"] }, tablet],
			],
			["Bob's list", () => listsClients("Bob"), [{ ...client, device: "Bob" }]],
		]);

		yield* disconnects("Alice");

		yield* outcomes([
			["Alice's list", () => listsClients("Alice"), [tablet]],
			["Claude asks", () => calls("Alice", "whoami"), SIGN_IN],
			["Claude renews", () => renews("Alice"), "400 invalid_grant"],
			["her tablet", () => calls("Alice's tablet", "whoami"), "Alice"],
			["Bob", () => calls("Bob", "whoami"), "Bob"],
		]);

		yield* connectsAgain();

		yield* outcomes([
			["Claude again", () => calls("Alice", "whoami"), "Alice"],
			["the old token", () => calls("Alice's old token", "whoami"), SIGN_IN],
		]);
	},
);

mcpStory.it(
	"the assistant that apps use in their stories works as Alice until she disconnects it",
	[],
	function* ({ connectsAnAssistant, disconnectsAssistant }) {
		const assistant = yield* connectsAnAssistant("Alice");

		yield* outcomes([
			["its tools", () => assistant.tools(), ["whoami", "accounts", "meet", "readFile"]],
			["a call", () => assistant.calls("whoami"), { answer: { text: "Alice" } }],
			["a tool for admins", () => assistant.calls("publish"), { refused: "Tool 'publish' not found" }],
		]);

		yield* disconnectsAssistant("Alice", assistant);

		yield* outcomes([["the same call", () => assistant.calls("whoami"), { refused: "MCP HTTP status 401" }]]);
	},
);

mcpStory.it(
	"a program with Alice's personal token acts as her at the MCP endpoint alone, Bob cannot end it, and it is out once she revokes it",
	[],
	function* ({ asksAppWithToken, asksWithInventedToken, asksWithToken, makesToken, timePasses, revokesTokens, tokens }) {
		const token = { created: "2026-01-01T00:00:00.000Z", name: "Morning briefing" };
		yield* outcomes([
			["the token", () => makesToken("Alice"), expect.stringMatching(/^story_pat_[\w-]{43}$/u)],
			["her list", () => tokens("Alice"), [{ ...token, used: "never" }]],
		]);
		yield* timePasses("2 days");
		yield* revokesTokens("Bob", "Alice");
		yield* outcomes([
			["the program", () => asksWithToken("Alice"), "Alice"],
			["the program at the app itself", () => asksAppWithToken("Alice"), "unauthorized"],
			["a program with an invented token", () => asksWithInventedToken(), SIGN_IN],
			["her list after its use", () => tokens("Alice"), [{ ...token, used: "2026-01-03T00:00:00.000Z" }]],
			["Bob's list", () => tokens("Bob"), []],
		]);

		yield* revokesTokens("Alice");

		yield* outcomes([
			["the program", () => asksWithToken("Alice"), SIGN_IN],
			["her list", () => tokens("Alice"), []],
		]);
	},
);

mcpStory.it(
	"Alice's personal token is refused while she is banned, and Gwen, a guest, gets none",
	[],
	function* ({ account, asksWithToken, makesToken }) {
		yield* makesToken("Alice");
		yield* account("Alice", "Ada bans them for good");

		yield* outcomes([
			["Alice's program", () => asksWithToken("Alice"), SIGN_IN],
			["Gwen", () => makesToken("Gwen"), "A token needs an account of your own."],
		]);
	},
);

for (const way of ["resetsPassword", "changesPassword"] as const) {
	mcpStory.it(
		`Alice ${way === "resetsPassword" ? "resets" : "changes"} her password: every client she connected is out and cannot renew, so is her personal token, and Bob's goes on`,
		[connected("Alice", "Alice", { offline: true }), connected("Alice", "Alice's tablet"), connected("Bob")],
		function* ({ asksWithToken, calls, makesToken, renews, [way]: setsNewPassword }) {
			yield* makesToken("Alice");

			yield* setsNewPassword("Alice");

			yield* outcomes([
				["Claude asks", () => calls("Alice", "whoami"), SIGN_IN],
				["Claude renews", () => renews("Alice"), "400 invalid_grant"],
				["her tablet", () => calls("Alice's tablet", "whoami"), SIGN_IN],
				["her personal token", () => asksWithToken("Alice"), SIGN_IN],
				["Bob", () => calls("Bob", "whoami"), "Bob"],
			]);
		},
	);
}

mcpStory.it(
	"Alice comes back after two days and mistypes her current password: the change is refused, and Claude goes on",
	[connected("Alice", "Alice", { offline: true })],
	function* ({ calls, changesPassword, timePasses, renews }) {
		yield* timePasses("2 days");

		yield* outcomes([
			["the change", () => changesPassword("Alice", "a-mistyped-password"), "APIError: Invalid password"],
			["Claude renews", () => renews("Alice"), "renewed"],
			["Claude asks", () => calls("Alice", "whoami"), "Alice"],
		]);
	},
);

mcpStory.it(
	"Claude renews its token without Alice, until she takes the mcp scope from it",
	[connected("Alice", "Alice", { offline: true })],
	function* ({ calls, narrows, renews }) {
		yield* outcomes([
			["it renews", () => renews("Alice"), "renewed"],
			["with the new token", () => calls("Alice", "whoami"), "Alice"],
		]);

		yield* narrows("Alice", ["offline_access"]);

		yield* outcomes([["its next request", () => calls("Alice", "whoami"), SIGN_IN]]);
	},
);

startStory.it("an app that names something twice for two audiences does not start and says who shares the name", [], function* ({ starts }) {
	yield* outcomes(
		(
			[
				["tool", "search"],
				["prompt", "summary"],
				["resource", "story://handbook"],
				["resource template", "story://notes/{param0}"],
			] as const
		).map(([kind, name]) => [
			`the same ${kind}`,
			() => starts(kind),
			`MCP ${kind} ${name} is registered by both audience 1 (every signed-in caller) and audience 2 (tools.use any); give it a name unique across the endpoint's audiences`,
		]),
	);
});
