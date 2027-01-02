import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { account, passwordOf } from "#test/accountStory.ts";

const DOWNLOAD = "Download my dataEverything that goes with your account, as one file";

account.it(
	"alice adds a Google account with another address, removes it again, and keeps her password",
	[],
	function* ({ choosesAtGoogle, dialog, fills, opens, presses, rows, untilUpToDate }) {
		yield* opens("alice", "/account");
		yield* presses("Add Google");
		yield* fills("Current password", passwordOf("alice"));
		yield* presses("Go to Google");
		yield* choosesAtGoogle("alice", "liddell");
		yield* outcomes([
			[
				"rows",
				() => rows(),
				["Namealice", "Emailalice@app.test", "Password", "Googleliddell@gmail.test", "Add another Google account", DOWNLOAD, "Delete account"],
			],
		]);

		yield* presses("Google");
		yield* outcomes([["dialog", () => dialog(), ["Google", "You can then no longer sign in with liddell@gmail.test. Your account stays."]]]);
		yield* presses("Remove Google");
		yield* untilUpToDate();

		yield* outcomes([["rows", () => rows(), ["Namealice", "Emailalice@app.test", "Password", "Add Google", DOWNLOAD, "Delete account"]]]);
	},
);

account.it(
	"grace came with Google alone: she keeps her only way to sign in, can have a password sent, and deletes her account by entering her address",
	[],
	function* ({ address, dialog, fills, mailTo, opens, presses, rows }) {
		yield* opens("grace", "/account");
		yield* outcomes([["rows", () => rows(), ["Namegrace", "PasswordNot set", "Google", "Add another Google account", DOWNLOAD, "Delete account"]]]);
		yield* presses("Google");
		yield* outcomes([["dialog", () => dialog(), ["Google", "This is your only way to sign in. Add another one first to remove it."]]]);
		yield* presses("Close");
		yield* presses("Password");
		yield* presses("Send link");
		yield* outcomes([
			["dialog", () => dialog(), ["Set a password", "We sent a link to grace@app.test. Open it to choose your password."]],
			["mail", () => mailTo(), "Reset your Notes password to grace@app.test"],
		]);
		yield* presses("Close");

		yield* presses("Delete account");
		yield* fills("Enter grace@app.test", "grace@app.test");
		yield* presses("Delete for good");

		yield* outcomes([["address", () => address(), "/"]]);
	},
);

account.it(
	"grace signed in two days ago, so before a deletion she signs in with Google again and lands in the dialog that she left",
	[],
	function* ({ address, choosesAtGoogle, dialog, opens, presses, timePasses }) {
		yield* opens("grace", "/account");
		yield* timePasses("2 days");
		yield* opens("grace", "/account");
		yield* presses("Delete account");
		yield* outcomes([
			["dialog", () => dialog(), ["Delete your account", "Your notes go with it. This cannot be undone.", "First show that it is you."]],
		]);

		yield* presses("Sign in with Google again");
		yield* choosesAtGoogle("grace", "grace");

		yield* outcomes([
			["address", () => Effect.map(address(), (own) => own.split(".")[0]), "/account#delete-account"],
			["dialog", () => dialog(), ["Delete your account", "Your notes go with it. This cannot be undone."]],
		]);
	},
);

account.it(
	"grace picks another Google account when she signs in again: nothing asks her to delete that one, and she reads whose page it is",
	[],
	function* ({ choosesAtGoogle, dialog, opens, presses, refusals, timePasses }) {
		yield* opens("grace", "/account");
		yield* timePasses("2 days");
		yield* opens("grace", "/account");
		yield* presses("Delete account");
		yield* presses("Sign in with Google again");
		yield* choosesAtGoogle("grace", "grace-at-work");

		yield* outcomes([
			["dialog", () => dialog(), []],
			[
				"words",
				() => refusals(),
				["You signed in to another account: grace-at-work@gmail.test. To go on with yours, sign out and choose the account that you came with."],
			],
		]);
	},
);

account.it(
	"a visitor who wanted the account page reaches it with Google, and whoever Google sends back refused reads why",
	[],
	function* ({ address, buttons, choosesAtGoogle, opens, presses, refusals, rows }) {
		yield* opens("a visitor", "/sign-in?returnTo=%2Faccount");
		yield* outcomes([["buttons", () => buttons(), ["Sign in", "Continue with Google"]]]);
		yield* presses("Continue with Google");
		yield* choosesAtGoogle("a visitor", "carol");
		yield* outcomes([
			["address", () => address(), "/account"],
			["rows", () => rows(), ["Namecarol", "PasswordNot set", "Googlecarol@gmail.test", "Add another Google account", DOWNLOAD, "Delete account"]],
		]);

		yield* opens("another visitor", "/sign-in?error=account_not_linked");
		yield* outcomes([
			["refused", () => refusals(), ["This email has an account that was never confirmed. Sign in with your password and confirm it first."]],
		]);
	},
);
