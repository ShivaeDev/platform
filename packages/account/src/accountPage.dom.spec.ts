import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { account, passwordOf } from "#test/accountStory.ts";

const DOWNLOAD = "Download my dataEverything that goes with your account, as one file";

account.it("alice gives herself another name and reads it on her account page", [], function* ({ fills, opens, presses, rows, untilUpToDate }) {
	yield* opens("alice", "/account");
	yield* outcomes([["rows", () => rows(), ["Namealice", "Emailalice@app.test", "Password", "Add Google", DOWNLOAD, "Delete account"]]]);

	yield* presses("Name");
	yield* fills("Name", "Alice Liddell");
	yield* presses("Save name");
	yield* untilUpToDate();

	yield* outcomes([["rows", () => rows(), ["NameAlice Liddell", "Emailalice@app.test", "Password", "Add Google", DOWNLOAD, "Delete account"]]]);
});

account.it(
	"alice asks for another email address: a wrong password says so beside its field, the right one sends a link and says where to open it",
	[],
	function* ({ dialog, fills, mailTo, opens, presses, refusals }) {
		const explained = "First you approve the change in an email to alice@app.test. Then you confirm the new address.";
		yield* opens("alice", "/account");
		yield* presses("Email");
		yield* fills("New email", "liddell@app.test");
		yield* fills("Current password", "not-her-password");
		yield* presses("Send approval link");
		yield* outcomes([
			["refused", () => refusals(), ["The password is incorrect."]],
			["dialog", () => dialog(), ["Change email", explained]],
		]);

		yield* fills("Current password", passwordOf("alice"));
		yield* presses("Send approval link");

		yield* outcomes([
			[
				"dialog",
				() => dialog(),
				[
					"Change email",
					"If liddell@app.test has no account here yet, a link is on its way to alice@app.test. Open it to approve the change. The next link goes to liddell@app.test.",
				],
			],
			["mail", () => mailTo(), "Approve your Notes email change to alice@app.test"],
		]);
	},
);

account.it(
	"ben has not confirmed his address: he is asked to, gets the link, and cannot add Google until then",
	[],
	function* ({ mailTo, notes, opens, presses, rows }) {
		yield* opens("ben", "/account");
		yield* outcomes([["rows", () => rows(), ["Nameben", "Emailben@app.testNot confirmed", "Password", DOWNLOAD, "Delete account"]]]);

		yield* presses("Send confirmation link");

		yield* outcomes([
			["note", () => notes(), ["A link is on its way to ben@app.test."]],
			["mail", () => mailTo(), "Confirm your Notes account to ben@app.test"],
		]);
	},
);

account.it(
	"alice changes her password, stays signed in here, and needs the new one from then on",
	[],
	function* ({ dialog, fills, opens, presses, refusals }) {
		yield* opens("alice", "/account");
		yield* presses("Password");
		yield* fills("Current password", passwordOf("alice"));
		yield* fills("New password", "another-long-password");
		yield* presses("Change password");
		yield* outcomes([["dialog", () => dialog(), ["Change password", "Password changed. Your other devices are signed out."]]]);

		yield* presses("Close");
		yield* presses("Delete account");
		yield* fills("Password", passwordOf("alice"));
		yield* presses("Delete for good");

		yield* outcomes([["the old password", () => refusals(), ["The password is incorrect."]]]);
	},
);

account.it(
	"alice deletes her account with her password, and the home page says that everything is gone",
	[],
	function* ({ address, dialog, fills, heading, notices, opens, presses }) {
		yield* opens("alice", "/account");
		yield* presses("Delete account");
		yield* outcomes([["dialog", () => dialog(), ["Delete your account", "Your notes go with it. This cannot be undone."]]]);
		yield* fills("Password", passwordOf("alice"));
		yield* presses("Delete for good");
		yield* outcomes([
			["address", () => address(), "/"],
			["page", () => heading(), "Home"],
			["notice", () => notices(), ["Your account is deleted."]],
		]);

		yield* opens("alice", "/account");
		yield* outcomes([["her old session", () => address(), "/sign-in?returnTo=%2Faccount"]]);
	},
);
