import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { googleVisit } from "#platform-stories/test-support/googleVisit.ts";

const ROWS = "section button[aria-label]";

googleVisit.it(
	"alice, who has a password, reaches her account with Google, and after a sign-out the page says that Google was the last way",
	[],
	function* ({ comesBackFromGoogle, opensApp }) {
		const signIn = yield* opensApp("/sign-in?returnTo=/account");
		yield* signIn.click({ name: "Continue with Google", role: "button" });
		yield* signIn.settle();
		yield* signIn.closes();

		const account = yield* comesBackFromGoogle("alice");
		yield* outcomes([
			["page", account.route, "/account"],
			[
				"rows",
				() => account.controlTexts(ROWS),
				[
					"Namealice",
					"Emailalice@app.test",
					"Password",
					"Googlealice@app.test",
					"Add another Google account",
					"Download my dataEverything that goes with your account, as one file",
					"Delete account",
				],
			],
		]);

		yield* account.click({ name: "Menu", role: "button" });
		yield* account.click({ name: "Sign out", role: "button" });
		yield* account.settle();
		yield* account.closes();
		const next = yield* opensApp("/sign-in");
		yield* outcomes([["buttons", () => next.controlTexts("main button:not(.kit-icon-button)"), ["Sign in", "Continue with GoogleLast used"]]]);
	},
);

googleVisit.it(
	"grace comes with Google alone, may set a password, and deletes her account by entering her address",
	[],
	function* ({ comesBackFromGoogle, opensApp }) {
		const signIn = yield* opensApp("/sign-in?returnTo=/account");
		yield* signIn.click({ name: "Continue with Google", role: "button" });
		yield* signIn.settle();
		yield* signIn.closes();
		const account = yield* comesBackFromGoogle("grace");
		yield* outcomes([
			[
				"rows",
				() => account.controlTexts(ROWS),
				[
					"Namegrace",
					"PasswordNot set",
					"Googlegrace@app.test",
					"Add another Google account",
					"Download my dataEverything that goes with your account, as one file",
					"Delete account",
				],
			],
		]);

		yield* account.click({ name: "Delete account", role: "button" });
		yield* account.enter({ label: "Enter grace@app.test" }, "grace@app.test");
		yield* account.click({ name: "Delete for good", role: "button" });
		yield* account.settle();
		yield* outcomes([
			["address", account.route, "/"],
			["page", account.heading, "[Placeholder] Your app"],
		]);
	},
);
