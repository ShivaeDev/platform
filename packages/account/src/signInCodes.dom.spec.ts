import { Effect } from "effect";
import { expect, vi } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { membersOnly, refusedByRule, withCodes } from "#test/accountStory.ts";

const DOWNLOAD = "Download my dataEverything that goes with your account, as one file";

withCodes.it(
	"dora is new: she gives her address, types the code from her mail, says her name, and is where she wanted to go",
	[],
	function* ({ address, fills, focused, focusedHint, heading, links, mailedCode, opens, presses, rows, spoken }) {
		yield* opens("a visitor", "/account");
		yield* outcomes([["leads elsewhere", () => links(), []]]);
		yield* fills("Email", "dora@app.test");
		yield* presses("Send me a code");
		yield* outcomes([
			["page", () => heading(), "Enter your code"],
			["focus", () => focused(), "Code"],
			[
				"read with it",
				() => focusedHint(),
				["We sent six digits to dora@app.test. Type them here within 10 minutes. No mail? Look in the spam folder."],
			],
		]);
		const code = yield* mailedCode();
		yield* fills("Code", `${code.slice(0, 3)} ${code.slice(3)}`);
		yield* presses("Continue");
		yield* outcomes([
			["page", () => heading(), "What is your name?"],
			["focus", () => focused(), "Name"],
			["spoken", () => spoken(), "dora@app.test has no account here yet. Did you join with another email? Then use that one."],
		]);
		yield* fills("Name", "Dora");
		yield* presses("Create account");
		yield* outcomes([
			["address", () => address(), "/account"],
			["rows", () => rows(), ["NameDora", "Emaildora@app.test", "Add Google", DOWNLOAD, "Delete account"]],
		]);
	},
);

withCodes.it(
	"her phone closes the page while alice reads her mail: she comes back to the field for the code",
	[],
	function* ({ address, fills, heading, mailedCode, opens, presses, told }) {
		yield* opens("alice", "/");
		yield* opens("a visitor", "/sign-in?returnTo=%2Fnotes");
		yield* fills("Email", "alice@app.test");
		yield* presses("Send me a code");
		const code = yield* mailedCode();
		yield* opens("a visitor", "/sign-in?returnTo=%2Fnotes");
		yield* outcomes([["page", () => heading(), "Enter your code"]]);
		yield* fills("Code", code === "111111" ? "222222" : "111111");
		yield* presses("Continue");
		yield* outcomes([["refused", () => told(), ["That code is wrong. Check it in the newest email."]]]);
		yield* fills("Code", code);
		yield* presses("Continue");
		yield* outcomes([["address", () => address(), "/notes"]]);
	},
);

withCodes.it("dora comes back after ten minutes, and her page begins with the address again", [], function* (verbs) {
	const { fills, heading, opens, presses, timePasses } = verbs;
	yield* opens("a visitor", "/sign-in");
	yield* fills("Email", "dora@app.test");
	yield* presses("Send me a code");
	yield* timePasses("11 minutes");
	yield* opens("a visitor", "/sign-in");
	yield* outcomes([["too late", () => heading(), "Sign in"]]);
});

withCodes.it("alice's browser stores nothing for a page: she still gets in with her code", [], function* (verbs) {
	const { address, fills, mailedCode, opens, presses } = verbs;
	vi.stubGlobal("localStorage", undefined);
	yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllGlobals()));
	yield* opens("alice", "/");
	yield* opens("a visitor", "/sign-in?returnTo=%2Fnotes");
	yield* fills("Email", "alice@app.test");
	yield* presses("Send me a code");
	yield* fills("Code", yield* mailedCode());
	yield* presses("Continue");
	yield* outcomes([["address", () => address(), "/notes"]]);
});

withCodes.it("dora mistyped her address, goes back and gives the right one", [], function* (verbs) {
	const { buttons, fills, heading, mailTo, opens, presses } = verbs;
	yield* opens("a visitor", "/sign-in");
	yield* fills("Email", "dorra@app.test");
	yield* presses("Send me a code");
	yield* mailTo();
	yield* presses("Use another email");
	yield* outcomes([
		["page", () => heading(), "Sign in"],
		["buttons", () => buttons(), ["Send me a code", "Continue with Google"]],
	]);
	yield* fills("Email", "dora@app.test");
	yield* presses("Send me a code");
	const first = yield* mailTo();
	yield* presses("Send another code");
	const second = yield* mailTo();
	yield* outcomes([
		[
			"both went to her",
			() => [first, second].map((mail) => mail.slice(6)),
			Array.from({ length: 2 }, () => " is your code for Notes to dora@app.test"),
		],
	]);
});

membersOnly.it("the page of a club tells nobody who is a member", [], function* ({ fills, focusedHint, heading, mails, opens, presses }) {
	yield* opens("a visitor", "/sign-in");
	yield* fills("Email", "stranger@app.test");
	yield* presses("Send me a code");
	yield* outcomes([
		["page", () => heading(), "Enter your code"],
		[
			"words",
			() => focusedHint(),
			["If stranger@app.test has an account, six digits are on their way. Type them here within 10 minutes. No mail? Look in the spam folder."],
		],
		["mails", () => mails(), 0],
	]);
});

withCodes.it(
	"erin signed in days ago: before she deletes her account she types a new code in the dialog, where the first one ends after three mistakes",
	[],
	function* ({ buttons, dialog, fills, focused, focusedHint, heading, mailedCode, opens, presses, timePasses, told, untilUpToDate }) {
		yield* opens("erin", "/account");
		yield* timePasses("2 days");
		yield* opens("erin", "/account");
		yield* presses("Delete account");
		yield* presses("Send me a code");
		yield* outcomes([
			["focus", () => focused(), "Code"],
			[
				"read with it",
				() => focusedHint(),
				["We sent six digits to erin@app.test. Type them here within 10 minutes. No mail? Look in the spam folder."],
			],
		]);
		const wrong = (yield* mailedCode()) === "111111" ? "222222" : "111111";
		for (const _ of [1, 2, 3]) {
			yield* fills("Code", wrong);
			yield* presses("Continue");
		}
		yield* outcomes([["told", () => told(), ["That code no longer works. Press “Send another code”."]]]);
		yield* presses("Send another code");
		yield* outcomes([
			["focus again", () => focused(), "Code"],
			["read with it", () => focusedHint(), ["You asked for 2 codes. Only the newest one works."]],
		]);
		yield* fills("Code", yield* mailedCode());
		yield* presses("Continue");
		yield* untilUpToDate();
		yield* outcomes([
			["dialog", () => dialog(), ["Delete your account", "Your notes go with it. This cannot be undone."]],
			["buttons", () => buttons(), ["Delete for good", "Keep my account"]],
		]);
		yield* fills("Enter erin@app.test", "erin@app.test");
		yield* presses("Delete for good");
		yield* outcomes([["gone", () => heading(), "Home"]]);
	},
);

withCodes.it(
	"her phone closes the page while erin reads the mail for the dialog: she opens the dialog again, and the field is there",
	[],
	function* ({ buttons, fills, mailedCode, opens, presses, timePasses, untilUpToDate }) {
		yield* opens("erin", "/account");
		yield* timePasses("2 days");
		yield* opens("erin", "/account");
		yield* presses("Delete account");
		yield* presses("Send me a code");
		const code = yield* mailedCode();
		yield* opens("erin", "/account");
		yield* presses("Delete account");
		yield* fills("Code", code);
		yield* presses("Continue");
		yield* untilUpToDate();
		yield* outcomes([["buttons", () => buttons(), ["Delete for good", "Keep my account"]]]);
	},
);

withCodes.it("alice changes her address without a password", [], function* (verbs) {
	const { fills, heading, mailedLink, opens, presses, rows } = verbs;
	yield* opens("alice", "/account");
	yield* presses("Email");
	yield* fills("New email", "liddell@app.test");
	yield* presses("Send approval link");
	yield* opens("alice", yield* mailedLink());
	yield* outcomes([["page", () => heading(), "Change approved"]]);
	yield* opens("alice", yield* mailedLink());
	yield* opens("alice", "/account");
	yield* outcomes([["rows", () => rows(), ["Namealice", "Emailliddell@app.test", "Add Google", DOWNLOAD, "Delete account"]]]);
});

membersOnly.it("a stranger comes to the club with Google, and reads why not", [], function* ({ address, choosesAtGoogle, presses, opens, told }) {
	yield* opens("a visitor", "/sign-in");
	yield* presses("Continue with Google");
	yield* choosesAtGoogle("a visitor", "stranger");
	yield* outcomes([
		["told", () => told(), ["Nobody has an account here with this email. Ask whoever runs this for one."]],
		["address", () => address(), expect.stringContaining("/sign-in")],
	]);
});

refusedByRule.it("somebody whom the app refuses reads the app's own sentence", [], function* ({ fills, mailedCode, opens, presses, told }) {
	yield* opens("a visitor", "/sign-in");
	yield* fills("Email", "dora@app.test");
	yield* presses("Send me a code");
	yield* fills("Code", yield* mailedCode());
	yield* presses("Continue");
	yield* fills("Name", "Dora");
	yield* presses("Create account");
	yield* outcomes([["told", () => told(), ["Your membership has ended. Write to Ada."]]]);
});
