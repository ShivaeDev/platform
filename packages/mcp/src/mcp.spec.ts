import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { connected, developmentStory, mcpStory, signedIn } from "#test/mcpStory.ts";
import { startStory } from "#test/startStory.ts";

const SIGN_IN = "unauthorized, sign in through /.well-known/oauth-protected-resource/mcp";
const ADMIN_TOOLS = ["publish", "ledger", "audit", "reconcile"];
const MEMBER_TOOLS = ["whoami", "meet", "readFile"];

mcpStory.it("Alice connects Claude from nothing but the address, and it acts as her", [], function* ({ asksMcp, calls, connects, documents }) {
	yield* connects("Alice");

	yield* outcomes([
		["who Claude acts as", () => calls("Alice", "whoami"), "Alice"],
		["a client that writes bearer in lower case", () => asksMcp({ scheme: "bearer", token: "Alice" }), "Alice"],
		[
			"whether a cache may keep what led it to the sign-in",
			() => documents("Alice"),
			{ "authorization server": "no-store", "protected resource": "no-store", refusal: "no-store" },
		],
	]);
});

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
	"Alice sees only the tools for everyone, and a guessed administrator tool does not exist for her; Ada sees and uses all",
	[connected("Alice"), connected("Ada")],
	function* ({ calls, tools }) {
		const notice = { copies: 2, flags: [true, false], text: 'Hello, "Bob"\nWelcome' };

		yield* outcomes([
			["Ada's tools", () => tools("Ada"), [...MEMBER_TOOLS, ...ADMIN_TOOLS]],
			["Ada publishes", () => calls("Ada", "publish", { notice }), { by: "Ada", published: notice }],
			["Alice's tools", () => tools("Alice"), MEMBER_TOOLS],
			["Alice publishes", () => calls("Alice", "publish", { notice }), "no such tool"],
		]);
	},
);

mcpStory.it(
	"Codex, which speaks an older MCP, gives Alice and Ada the tools that each may use; a deploy ends its session, and it goes on without a new sign-in",
	[connected("Alice", "Alice's Codex"), connected("Ada", "Ada's Codex")],
	function* ({ calls, deploys, startsNewSession, tools }) {
		yield* outcomes([
			["Ada's tools", () => tools("Ada's Codex"), [...MEMBER_TOOLS, ...ADMIN_TOOLS]],
			["who Ada's Codex acts as", () => calls("Ada's Codex", "whoami"), "Ada"],
			["Alice's tools", () => tools("Alice's Codex"), MEMBER_TOOLS],
			["who Alice's Codex acts as", () => calls("Alice's Codex", "whoami"), "Alice"],
			["Alice publishes", () => calls("Alice's Codex", "publish"), "no such tool"],
		]);

		yield* deploys();
		yield* outcomes([["its next call", () => calls("Alice's Codex", "whoami"), "its session is over"]]);
		yield* startsNewSession("Alice's Codex");

		yield* outcomes([["in the new session", () => calls("Alice's Codex", "whoami"), "Alice"]]);
	},
);

mcpStory.it(
	"Ada steps down, and her connected Claude loses the administrator tools at once",
	[connected("Ada")],
	function* ({ calls, stepsDown, tools }) {
		yield* outcomes([["before", () => tools("Ada"), [...MEMBER_TOOLS, ...ADMIN_TOOLS]]]);

		yield* stepsDown("Ada");

		yield* outcomes([
			["her tools", () => tools("Ada"), MEMBER_TOOLS],
			["she publishes", () => calls("Ada", "publish"), "no such tool"],
		]);
	},
);

mcpStory.it(
	"Alice and Bob call at the same time, and each acts as themselves",
	[connected("Alice"), connected("Bob")],
	function* ({ callsTogether }) {
		yield* outcomes([
			[
				"who each call acts for, before and after the other",
				() => callsTogether("meet", ["Alice", "Bob"]),
				[
					{ after: "Alice, alice@app.test", before: "Alice, alice@app.test" },
					{ after: "Bob, bob@app.test", before: "Bob, bob@app.test" },
				],
			],
		]);
	},
);

mcpStory.it("a tool that fails tells Ada so in the app's words, without its connection string", [connected("Ada")], function* ({ calls }) {
	yield* outcomes([
		["it refuses", () => calls("Ada", "publish"), { failed: ["Write a notice first"] }],
		["its database is down", () => calls("Ada", "ledger"), { failed: ["Story app is busy. Try again soon."] }],
		["it fails unexpectedly", () => calls("Ada", "audit"), { failed: ["Story app hit a snag."] }],
		["it crashes", () => calls("Ada", "reconcile"), { failed: ["Story app hit a snag."] }],
	]);
});

mcpStory.it(
	"Alice cancels a call: its file closes, and her next call works",
	[connected("Alice")],
	function* ({ calls, cancelsReading, file, startsReading }) {
		yield* startsReading("Alice");
		yield* outcomes([["the file while it is read", () => file(), "open"]]);

		yield* cancelsReading();

		yield* outcomes([
			["the file", () => file(), "closed"],
			["the next call", () => calls("Alice", "readFile"), "file contents"],
		]);
	},
);

mcpStory.it(
	"Alice's Claude is shut out while she is banned or not admitted and comes back with the same token; once her account is removed it stays out, and Bob's goes on",
	[connected("Alice"), connected("Bob")],
	function* ({ account, admits, calls, passes }) {
		yield* account("Alice", "Ada bans them for ten minutes");
		yield* outcomes([["banned for ten minutes", () => calls("Alice", "whoami"), SIGN_IN]]);
		yield* passes("11 minutes");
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

for (const way of ["resetsPassword", "changesPassword"] as const) {
	mcpStory.it(
		`Alice ${way === "resetsPassword" ? "resets" : "changes"} her password: every client she connected is out and cannot renew, and Bob's goes on`,
		[connected("Alice", "Alice", { offline: true }), connected("Alice", "Alice's tablet"), connected("Bob")],
		function* ({ calls, renews, [way]: setsNewPassword }) {
			yield* setsNewPassword("Alice");

			yield* outcomes([
				["Claude asks", () => calls("Alice", "whoami"), SIGN_IN],
				["Claude renews", () => renews("Alice"), "400 invalid_grant"],
				["her tablet", () => calls("Alice's tablet", "whoami"), SIGN_IN],
				["Bob", () => calls("Bob", "whoami"), "Bob"],
			]);
		},
	);
}

mcpStory.it(
	"Alice comes back after two days and mistypes her current password: the change is refused, and Claude goes on",
	[connected("Alice", "Alice", { offline: true })],
	function* ({ calls, changesPassword, passes, renews }) {
		yield* passes("2 days");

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
			`MCP ${kind} ${name} is registered by both audience 1 (every signed-in caller) and audience 2 (admin.tools any); give it a name unique across the endpoint's audiences`,
		]),
	);
});
