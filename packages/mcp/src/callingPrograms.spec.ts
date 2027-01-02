import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { connected, mcpStory } from "#test/mcpStory.ts";

const SIGN_IN = "unauthorized, sign in through /.well-known/oauth-protected-resource/mcp";

mcpStory.it(
	"a tool tells Alice's Claude, her tablet and the program with her personal token apart, each as her own lists name it",
	[connected("Alice"), connected("Alice", "Alice's tablet")],
	function* ({ makesToken, programOf, programWithToken }) {
		yield* makesToken("Alice");

		yield* outcomes([
			["her Claude", () => programOf("Alice"), { device: "Alice", name: "Story client" }],
			["her tablet", () => programOf("Alice's tablet"), { device: "Alice's tablet", name: "Story client" }],
			["the program with her token", () => programWithToken("Alice"), { listed: true, name: "Morning briefing" }],
		]);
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
