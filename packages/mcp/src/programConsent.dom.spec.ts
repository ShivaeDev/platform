import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { consentStory } from "#test/consentStory.ts";
import { drawnBy } from "#test/drawnBy.ts";

const DONE = "Done.\nYou can go back to your program.";
const NOTHING_WAITS = "No connection is waiting\nThis request is not complete or has expired. Connect again from your program.";
const QUESTION = `Let a program use Notes as you?
Program
Claude
It chose this name itself.
Your answer goes to
This computer (localhost:8123)
Signed in as
Ada · ada@app.test
It can
use the tools of Notes as you
read your notes
add and remove notes
stay connected without asking you again
What it reads goes to whoever runs the program. You can end this at any time under Connected programs.
Allow only if you started this yourself just now.
Not nowAllow`;

const CONNECTED = `Connected programs
An assistant such as Claude can use Notes as you. Add a connector with this address to it, and it asks you to sign in.
https://notes.test/mcpCopy
Connected now
Claude
Connected Jan 1, 2026
Disconnect`;

consentStory.it(
	"no program can register itself to skip the question: Ada reads who asks and what the app says it can do, allows it, and the program lists its tools",
	[],
	function* ({ asks, opens, presses, registersToSkipTheQuestion, toolsOfProgram }) {
		yield* outcomes([
			["it asks to skip the question", () => registersToSkipTheQuestion(), expect.stringMatching(/^400 .*"invalid_client_metadata"/u)],
		]);
		yield* asks({ name: "Claude", offline: true });
		yield* outcomes([
			["the page", () => opens(), QUESTION],
			["her answer", () => presses("Allow"), DONE],
			["the program", () => toolsOfProgram(), ["whoami", "whichProgram", "accounts", "meet", "readFile", "publish", "ledger", "audit", "reconcile"]],
		]);
	},
);

consentStory.it(
	"Ada finds the address to connect and the assistant that she let in, which answers while her page is open, until she disconnects it there",
	[],
	function* ({ connectsAnAssistant, opensConnectedApps, presses }) {
		const assistant = yield* connectsAnAssistant();
		yield* outcomes([
			["the page", () => opensConnectedApps(), CONNECTED],
			["the assistant", () => assistant.calls("whoami"), { answer: { text: "Ada" } }],
			["once she disconnects it", () => presses("Disconnect Claude"), expect.stringMatching(/Connected now\nNothing is connected yet\.$/u)],
			["the assistant, once she disconnects it", () => assistant.calls("whoami"), { refused: "MCP HTTP status 401" }],
		]);
	},
);

consentStory.it(
	"a second token that Ada makes does not say that it is copied because she copied the first one",
	[],
	function* ({ makesAnotherToken, makesToken, presses }) {
		yield* makesToken("Morning briefing");
		yield* outcomes([
			["her page once she copies the first", () => presses("Copy"), expect.stringContaining("Copied")],
			["her page with the second", () => makesAnotherToken("Evening briefing"), expect.not.stringMatching(/Copied\.|Copied .*Evening/u)],
		]);
	},
);

consentStory.it(
	"when her browser refuses to copy the token, Ada reads that she can copy it herself",
	[],
	function* ({ browserRefusesToCopy, makesToken, notice, presses }) {
		yield* makesToken("Morning briefing");
		yield* browserRefusesToCopy();

		yield* presses("Copy");

		expect(yield* notice()).toMatch(/^Could not copy\. .*copy it yourself\.$/u);
	},
);

consentStory.it(
	"Ada makes a token for a program that cannot sign in, reads it once, and removes it from her list",
	[],
	function* ({ asksWithToken, makesToken, presses, reopensTokens }) {
		const page = yield* makesToken("Morning briefing");
		const [token = ""] = page.match(/story_pat_[\w-]{43}/u) ?? [];
		yield* outcomes([
			["her page", page, expect.stringContaining("The token for Morning briefing. Copy it now, because it is not shown again.")],
			["the program", () => asksWithToken(token), "Ada"],
			["her page later", () => reopensTokens(), expect.stringMatching(/Morning briefing\nCreated Jan 1, 2026 · Last used Jan 1, 2026\nRemove$/u)],
			["the token there", () => reopensTokens(), expect.not.stringContaining("story_pat_")],
		]);

		yield* presses("Remove Morning briefing");

		yield* outcomes([
			["her page", () => reopensTokens(), expect.not.stringContaining("Morning briefing")],
			["the program", () => asksWithToken(token), expect.stringContaining("unauthorized")],
		]);
	},
);

consentStory.it(
	"a token that Ada made is gone from her page once she has left it, also after Back",
	[],
	function* ({ leavesAndReturns, makesToken }) {
		yield* outcomes([
			["her page", () => makesToken("Morning briefing"), expect.stringContaining("story_pat_")],
			["after Back", () => leavesAndReturns(), expect.stringMatching(/Create token(?!.*story_pat_)/su)],
		]);
	},
);

consentStory.it(
	"a token that Ada made is not in what her browser keeps when she goes to paste it elsewhere",
	[],
	function* ({ keptInTheBrowser, leavesTheBrowser, makesToken }) {
		yield* makesToken("Morning briefing");

		yield* leavesTheBrowser();

		expect(yield* keptInTheBrowser()).not.toContain("story_pat_");
	},
);

consentStory.it("Ada answers not now, and the program gets no token", [], function* ({ asks, opens, presses, toolsOfProgram }) {
	yield* asks({ name: null });
	yield* outcomes([
		["who asks", () => opens(), expect.stringContaining("Program\nIt gave no name.\nYour")],
		[
			"what it can do",
			() => opens(),
			expect.stringContaining(
				"It can\nuse the tools of Notes as you\nread your notes\nadd and remove notes\nWhat it reads goes to whoever runs the program. You can end this at any time under Connected programs.\nAllow only",
			),
		],
		["her answer", () => presses("Not now"), DONE],
		["the program", () => toolsOfProgram(), "access_denied"],
	]);
});

consentStory.it(
	"Gwen, who tries the app as a guest, reads that a program needs an account of her own, and the server refuses her consent without the page too",
	[],
	function* ({ allowsWithoutPage, asks, opens }) {
		yield* asks({ name: "Claude" }, "Gwen");
		yield* outcomes([
			["the page", () => opens(), "You are here as a guest\nConnecting a program needs an account of your own."],
			["without the page", () => allowsWithoutPage(), expect.stringMatching(/^403 .*"guest_needs_account"/u)],
		]);
	},
);

consentStory.it(
	"a request that somebody changed, that is missing or that has expired leaves Ada nothing to allow, and a program on her computer is shown by its scheme",
	[],
	function* ({ asks, opens, timePasses, presses }) {
		yield* asks({ callback: "cursor://claude.ai/callback" });
		yield* outcomes([
			["somebody changed it", () => opens("another address for her answer"), NOTHING_WAITS],
			["it is missing", () => opens("no request"), NOTHING_WAITS],
			[
				"it goes to a program on her computer",
				() => opens(),
				expect.stringContaining("Your answer goes to\nAn app on this device (cursor:)\nSigned in as"),
			],
		]);
		yield* timePasses("11 minutes");
		yield* outcomes([
			["she allows it too late", () => presses("Allow"), expect.stringContaining("That did not work. Connect again from your program.")],
			["it has expired", () => opens(), NOTHING_WAITS],
		]);
	},
);

consentStory.it(
	"Ada, who is signed out, comes to the question after her sign-in, and after eleven minutes on that page she is simply signed in",
	[],
	function* ({ connectsSignedOut, hasPassword }) {
		yield* hasPassword();
		yield* outcomes([
			["at once", () => connectsSignedOut("1 second"), "signed in, on to /consent"],
			["after eleven minutes", () => connectsSignedOut("11 minutes"), "signed in on /sign-in"],
		]);
	},
);

consentStory.it.runIf({ configured: drawnBy === "effect-ui", requirement: "the page of Effect UI" })(
	"a click that falls through to the page from a window that lay over it does not allow the program, and half a second later Ada can",
	[],
	function* ({ asks, opens, timePasses, presses, windowAboveCloses }) {
		yield* asks({ name: "Claude" });
		yield* opens();
		yield* windowAboveCloses();
		yield* outcomes([["the click that falls through", () => presses("Allow"), expect.stringContaining("Allow only if")]]);
		yield* timePasses("1 second");
		yield* outcomes([["her own click", () => presses("Allow"), DONE]]);
	},
);

consentStory.it.runIf({ configured: drawnBy === "effect-ui", requirement: "the page of Effect UI" })(
	"Ada, who hears the page, stays in the list when a program or a token leaves it",
	[],
	function* ({ connectsAnAssistant, focused, makesAnotherToken, makesToken, opensConnectedApps, presses }) {
		yield* connectsAnAssistant();
		yield* opensConnectedApps();
		yield* presses("Disconnect Claude");
		const disconnected = yield* focused();
		yield* makesToken("Morning");
		yield* makesAnotherToken("Evening");
		yield* presses("Remove Morning");

		yield* outcomes([
			["after the last program", disconnected, "Nothing is connected yet."],
			["after one of two tokens", () => focused(), "Remove Evening"],
		]);
	},
);
