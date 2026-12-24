import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { connected, mcpStory } from "#test/mcpStory.ts";

const ADMIN_TOOLS = ["publish", "ledger", "audit", "reconcile"];
const MEMBER_TOOLS = ["whoami", "accounts", "meet", "readFile"];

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

mcpStory.it(
	"a tool reads which accounts its caller signs in with, as the app's screens do",
	[connected("Alice"), connected("Bob")],
	function* ({ calls }) {
		yield* outcomes([
			["Alice's accounts", () => calls("Alice", "accounts"), "Alice at story"],
			["Bob's accounts", () => calls("Bob", "accounts"), "Bob at story"],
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
