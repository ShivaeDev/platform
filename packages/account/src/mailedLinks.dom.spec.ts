import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { account, passwordOf } from "#test/accountStory.ts";

const CONFIRMED = [
	"Nameben",
	"Emailben@app.test",
	"Password",
	"Add Google",
	"Download my dataEverything that goes with your account, as one file",
	"Delete account",
];

account.it(
	"ben opens the link from his mail where he is signed in, and reads on the page he came from that he is confirmed",
	[],
	function* ({ address, mailedLink, notices, opens, presses, rows }) {
		yield* opens("ben", "/account");
		yield* presses("Send confirmation link");
		yield* opens("ben", yield* mailedLink());

		yield* outcomes([
			["address", () => address(), "/account"],
			["notice", () => notices(), ["Email confirmed"]],
			["rows", () => rows(), CONFIRMED],
		]);
	},
);

account.it(
	"on another device ben signs in first, and then reads there that he is confirmed",
	[],
	function* ({ address, fills, heading, mailedLink, notes, notices, opens, presses, rows }) {
		yield* opens("ben", "/account");
		yield* presses("Send confirmation link");
		yield* opens("a visitor", yield* mailedLink());
		yield* outcomes([
			["page", () => heading(), "Sign in to confirm your email"],
			["words", () => notes(), ["If you don't have an account here, close this page. Changing your email? Sign in with the old one."]],
		]);

		yield* presses("Sign in");
		yield* fills("Email", "ben@app.test");
		yield* fills("Password", passwordOf("ben"));
		yield* presses("Sign in");

		yield* outcomes([
			["address", () => address(), "/account"],
			["notice", () => notices(), ["Email confirmed"]],
			["rows", () => rows(), CONFIRMED],
		]);
	},
);

account.it(
	"alice approves her new address, reads that the next link waits there, and that one changes it",
	[],
	function* ({ address, fills, heading, mailedLink, notes, notices, opens, presses, rows }) {
		yield* opens("alice", "/account");
		yield* presses("Email");
		yield* fills("New email", "liddell@app.test");
		yield* fills("Current password", passwordOf("alice"));
		yield* presses("Send approval link");
		yield* opens("alice", yield* mailedLink());
		yield* outcomes([
			["page", () => heading(), "Change approved"],
			["words", () => notes(), ["Now open the link we sent to your new address."]],
		]);

		yield* opens("alice", yield* mailedLink());
		yield* outcomes([
			["address", () => address(), "/"],
			["notice", () => notices(), ["Email confirmed"]],
		]);

		yield* opens("alice", "/account");
		yield* outcomes([["email", () => Effect.map(rows(), ([, email]) => email), "Emailliddell@app.test"]]);
	},
);

account.it(
	"grace opens the link of ben's mail where she is signed in, and stays in her own account",
	[],
	function* ({ heading, mailedLink, opens, presses, rows }) {
		yield* opens("ben", "/account");
		yield* presses("Send confirmation link");
		yield* opens("grace", yield* mailedLink());
		yield* outcomes([["page", () => heading(), "This link is for another account"]]);

		yield* presses("Continue");

		yield* outcomes([["whose account", () => Effect.map(rows(), ([name]) => name), "Namegrace"]]);
	},
);

account.it("ben opens a link that no longer works, and asks for a new one there", [], function* ({ heading, mailTo, notes, opens, presses }) {
	yield* opens("ben", "/confirm-email?token=from-an-old-mail");
	yield* outcomes([["page", () => heading(), "This link doesn't work anymore"]]);

	yield* presses("Send confirmation link");

	yield* outcomes([
		["words", () => notes(), ["This link has expired or was already used.", "A link is on its way to ben@app.test."]],
		["mail", () => mailTo(), "Confirm your Notes account to ben@app.test"],
	]);
});

account.it("a visitor with an old link goes on to the first page", [], function* ({ address, opens, presses }) {
	yield* opens("a visitor", "/confirm-email?token=from-an-old-mail");
	yield* presses("Continue");

	yield* outcomes([["address", () => address(), "/"]]);
});
