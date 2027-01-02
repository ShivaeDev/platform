import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { account, confirmedOnly, kitOf, passwordOf, withoutMail } from "#test/accountStory.ts";
import { fewPages } from "#test/fewPages.ts";
import { startHost, startTallyHost } from "#test/hostApp.ts";

const DOWNLOAD = "Download my dataEverything that goes with your account, as one file";

account.it(
	"dora signs up from the page she wanted, and is there right away",
	[],
	function* ({ address, fills, follows, heading, opens, presses, rows }) {
		yield* opens("a visitor", "/account");
		yield* fills("Email", "dora@app.test");
		yield* follows("Create an account");
		yield* outcomes([["page", () => heading(), "Create an account"]]);
		yield* fills("Name", "Dora");
		yield* fills("Password", "dora-has-a-long-password");
		yield* presses("Create account");
		yield* outcomes([
			["address", () => address(), "/account"],
			["rows", () => rows(), ["NameDora", "Emaildora@app.testNot confirmed", "Password", DOWNLOAD, "Delete account"]],
		]);
	},
);

account.it(
	"alice forgot her password: her address goes along, the mail brings her to a page to choose another one, and that one lets her in where she wanted to go",
	[],
	function* ({ address, fills, follows, heading, mailedLink, notes, opens, presses, told }) {
		yield* opens("alice", "/notes");
		yield* opens("a visitor", "/sign-in?returnTo=%2Fnotes");
		yield* fills("Email", "alice@app.test");
		yield* presses("Sign in");
		yield* outcomes([["nothing typed", () => told(), ["Enter your password."]]]);
		yield* fills("Password", "not-her-password");
		yield* presses("Sign in");
		yield* outcomes([["refused", () => told(), ["The email address or the password is incorrect."]]]);
		yield* follows("Forgot your password?");
		yield* presses("Send reset link");
		yield* outcomes([["sent", () => notes(), ["If alice@app.test has an account, a link is on its way. It works once, for one hour."]]]);

		const link = yield* mailedLink();
		yield* opens("a visitor", link);
		yield* fills("New password", "another-long-password");
		yield* presses("Save password");
		yield* outcomes([["changed", () => heading(), "Password changed"]]);
		yield* follows("Sign in");
		yield* fills("Email", "alice@app.test");
		yield* fills("Password", "another-long-password");
		yield* presses("Sign in");
		yield* outcomes([["address", () => address(), "/notes"]]);

		yield* opens("another visitor", link);
		yield* fills("New password", passwordOf("alice"));
		yield* presses("Save password");
		yield* outcomes([["spent", () => heading(), "This link doesn't work anymore"]]);
	},
);

account.it("ben is asked to confirm on a page of the app's own, and the link brings him back to it", [], function* (verbs) {
	const { address, mailedLink, notes, opens, presses } = verbs;
	yield* opens("ben", "/notes?tag=garden");
	yield* presses("Send confirmation link");
	yield* outcomes([["note", () => notes(), ["A link is on its way to ben@app.test."]]]);
	yield* opens("ben", yield* mailedLink());
	yield* outcomes([["address", () => address(), "/notes?tag=garden"]]);
});

account.it(
	"grace came with Google alone: the mail from her account page brings her to a page to choose a password, also where she is signed in",
	[],
	function* ({ address, fills, follows, heading, mailedLink, opens, presses }) {
		yield* opens("grace", "/account");
		yield* presses("Password");
		yield* presses("Send link");
		yield* opens("grace", yield* mailedLink());
		yield* outcomes([["page", () => heading(), "Choose a new password"]]);
		yield* fills("New password", "grace-has-a-long-password");
		yield* presses("Save password");
		yield* outcomes([["changed", () => heading(), "Password changed"]]);
		yield* follows("Sign in");
		yield* outcomes([["address", () => address(), "/sign-in"]]);
	},
);

withoutMail.it("a server that sends no mail offers nothing that would need one", [], function* ({ notes, opens, rows }) {
	yield* opens("ben", "/account");
	yield* outcomes([
		["rows", () => rows(), ["Nameben", "Password", "Download my dataEverything that goes with your account, as one file", "Delete account"]],
		["note", () => notes(), []],
	]);
});

account.it(
	"grace is signed in where alice's link opens, and reads that it is for another account",
	[],
	function* ({ fills, heading, mailedLink, opens, presses }) {
		yield* opens("alice", "/account");
		yield* presses("Email");
		yield* fills("New email", "liddell@app.test");
		yield* fills("Current password", passwordOf("alice"));
		yield* presses("Send approval link");
		yield* opens("grace", yield* mailedLink());
		yield* outcomes([["page", () => heading(), "This link is for another account"]]);
	},
);

confirmedOnly.it(
	"carol signs up from an invitation, confirms her address, and reaches what she was invited to",
	[],
	function* ({ address, fills, focused, heading, links, mailedLink, opens, presses, spoken, windowTitle }) {
		yield* opens("a visitor", "/sign-up?returnTo=%2Faccount");
		yield* fills("Name", "Carol");
		yield* fills("Email", "carol@app.test");
		yield* fills("Password", "carol-has-a-long-password");
		yield* presses("Create account");
		yield* outcomes([
			["page", () => heading(), "Check your inbox"],
			["window", () => windowTitle(), "Check your inbox"],
			["focus", () => focused(), "Check your inbox"],
			["spoken", () => spoken(), "We sent a link to carol@app.test. Open it to finish your account."],
			["way on, when she opens the mail on her phone", () => links(), ["Sign in"]],
		]);
		yield* opens("a visitor", yield* mailedLink());
		yield* outcomes([["address", () => address(), "/account"]]);
	},
);

confirmedOnly.it(
	"alice follows an invitation, forgot that she has an account, and the mail that says so still leads to what she was invited to",
	[],
	function* ({ address, fills, mailedLink, opens, presses }) {
		yield* opens("alice", "/");
		yield* opens("a visitor", "/sign-up?returnTo=%2Faccount");
		yield* fills("Name", "Alice");
		yield* fills("Email", "alice@app.test");
		yield* fills("Password", passwordOf("alice"));
		yield* presses("Create account");
		const link = yield* mailedLink();
		yield* opens("a visitor", link);
		yield* fills("Email", "alice@app.test");
		yield* fills("Password", passwordOf("alice"));
		yield* presses("Sign in");
		yield* outcomes([["address", () => address(), "/account"]]);
	},
);

confirmedOnly.it(
	"dora never got her mail: when she signs in she reads that a link waits, and has another one sent there",
	[],
	function* ({ address, fills, heading, mailedLink, notes, opens, presses, timePasses }) {
		yield* opens("a visitor", "/sign-up");
		yield* fills("Name", "Dora");
		yield* fills("Email", "dora@app.test");
		yield* fills("Password", "dora-has-a-long-password");
		yield* presses("Create account");
		yield* mailedLink();
		yield* timePasses("2 minutes");

		yield* opens("another visitor", "/sign-in?returnTo=%2Faccount");
		yield* fills("Email", "dora@app.test");
		yield* fills("Password", "dora-has-a-long-password");
		yield* presses("Sign in");
		yield* outcomes([
			["page", () => heading(), "Confirm your email first"],
			["words", () => notes(), ["Open the link that we sent to dora@app.test."]],
		]);

		yield* presses("Send another link");
		yield* opens("another visitor", yield* mailedLink());
		yield* presses("Sign in");
		yield* fills("Email", "dora@app.test");
		yield* fills("Password", "dora-has-a-long-password");
		yield* presses("Sign in");
		yield* outcomes([["address", () => address(), "/account"]]);
	},
);

withoutMail.it("a server that sends no mail does not offer to send a link for a new password", [], function* ({ links, opens }) {
	yield* opens("a visitor", "/sign-in");
	yield* outcomes([["links", () => links(), ["Create an account"]]]);
});

withoutMail.it("a server that sends no mail asks nobody to confirm an address", [], function* ({ everywhere, opens, untilUpToDate }) {
	yield* opens("ben", "/notes");
	yield* untilUpToDate();
	yield* outcomes([["page", () => everywhere(), ["Your notes"]]]);
});

const signInAlone = kitOf(startHost, fewPages);
const providersAlone = kitOf(startTallyHost, fewPages);

signInAlone.it("an app with the page to sign in alone asks for a password where the server has them, and links nowhere", [], function* (verbs) {
	const { address, fills, links, opens, presses, untilUpToDate } = verbs;
	yield* opens("alice", "/");
	yield* opens("a visitor", "/sign-in");
	yield* untilUpToDate();
	yield* outcomes([["links", () => links(), []]]);
	yield* fills("Email", "alice@app.test");
	yield* fills("Password", passwordOf("alice"));
	yield* presses("Sign in");
	yield* outcomes([["in", () => address(), "/"]]);
});

providersAlone.it(
	"an app without passwords shows a button for each provider in a look of its own",
	[],
	function* ({ everywhere, opens, untilUpToDate }) {
		yield* opens("a visitor", "/sign-in");
		yield* untilUpToDate();
		yield* outcomes([["page", () => everywhere(), ["Coverage reports", "Continue with GitHub", "Continue with Google"]]]);
	},
);

providersAlone.it(
	"the button to a provider stays off while the browser leaves, and works again when the person comes back",
	[],
	function* ({ comesBack, off, opens, presses, untilUpToDate }) {
		yield* opens("a visitor", "/sign-in");
		yield* untilUpToDate();
		yield* presses("Continue with GitHub");
		yield* outcomes([["leaving", () => off(), ["Continue with GitHub"]]]);
		yield* comesBack();
		yield* outcomes([["back", () => off(), []]]);
	},
);
