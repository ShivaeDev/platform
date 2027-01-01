import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const SITE = "https://notes.example.com";

for (const system of ["Android", "iOS"] as const) {
	nativeShell.it(
		`on ${system}, a link that starts the app opens its page once alice has signed in, and does not come back when she has gone on`,
		[installed(system, { account: "alice", link: `${SITE}/join/k7?token=secret#names` })],
		function* ({ follow, heading, opensLink, path, reloadsPage, signsIn, webStorage }) {
			expect(yield* heading()).toBe("Sign in");
			yield* signsIn("alice");
			yield* outcomes([
				["heading", () => heading(), "Join k7"],
				["path", () => path(), "/join/k7?token=secret#names"],
			]);

			yield* opensLink("com.example.notes://settings", "open");
			expect(yield* heading()).toBe("Settings");
			yield* follow("Your notes");
			yield* reloadsPage();

			yield* outcomes([
				["heading after the page loaded again", () => heading(), "Your notes"],
				["web storage", () => webStorage(), expect.not.stringContaining("secret")],
			]);
		},
	);
}

nativeShell.it(
	"an app opened from its icon stays where the person went after a link when its page loads again",
	[installed("iOS", { login: "alice" })],
	function* ({ follow, heading, opensLink, reloadsPage }) {
		yield* opensLink("com.example.notes://settings", "open");
		yield* follow("Your notes");

		yield* reloadsPage();

		expect(yield* heading()).toBe("Your notes");
	},
);

nativeShell.it(
	"back returns from a link that arrived twice to the link that started the app, and from there it leaves the app",
	[installed("Android", { link: `${SITE}/join/fern`, login: "alice" })],
	function* ({ heading, inFront, opensLink, pressesBack }) {
		yield* opensLink(`${SITE}/join/k7`, "open");
		yield* opensLink(`${SITE}/join/k7`, "open");
		expect(yield* heading()).toBe("Join k7");

		yield* pressesBack();
		yield* outcomes([
			["heading", () => heading(), "Join fern"],
			["in front", () => inFront(), true],
		]);

		yield* pressesBack();
		expect(yield* inFront()).toBe(false);
	},
);

nativeShell.it(
	"a link that the app does not declare leaves the person where they are",
	[installed("Android", { login: "alice" })],
	function* ({ opensLink, path }) {
		yield* opensLink(`${SITE}/settings`, "open");
		yield* opensLink("https://elsewhere.example/join/k7", "open");
		yield* opensLink("com.example.reader://settings", "open");

		expect(yield* path()).toBe("/");
	},
);

nativeShell.it(
	"back closes every kind of dialog before it leaves the page, however the app or the browser draws and hides it",
	[installed("Android", { login: "alice" })],
	function* ({ dialogUntilBack, follow, heading, pressesBack }) {
		yield* follow("Settings");
		yield* follow("Your notes");

		yield* outcomes([
			["asks before something is lost", () => dialogUntilBack("Delete all"), { left: [], opened: ["Delete every note?"] }],
			["taken out of the page", () => dialogUntilBack("Rename"), { left: [], opened: ["Rename the list"] }],
			["not displayed", () => dialogUntilBack("Sort"), { left: [], opened: ["Sort the notes"] }],
			["faded out", () => dialogUntilBack("Filter"), { left: [], opened: ["Filter the notes"] }],
			["invisible", () => dialogUntilBack("Print"), { left: [], opened: ["Print the notes"] }],
			["moved off the screen", () => dialogUntilBack("Menu"), { left: [], opened: ["Every list"] }],
			["drawn by the browser", () => dialogUntilBack("Share"), { left: [], opened: ["Share your notes"] }],
			["heading", () => heading(), "Your notes"],
		]);

		yield* pressesBack();
		expect(yield* heading()).toBe("Settings");
	},
);

nativeShell.it(
	"back leaves the page while a notice stands in the corner",
	[installed("Android", { login: "alice" })],
	function* ({ click, follow, heading, pressesBack }) {
		yield* follow("Settings");
		yield* follow("Your notes");
		yield* click("Archive");

		yield* pressesBack();
		expect(yield* heading()).toBe("Settings");
	},
);

nativeShell.it(
	"back closes the menu of a dialog, which hides the dialog from screen readers, and then the dialog",
	[installed("Android", { login: "alice" })],
	function* ({ click, dialogs, inFront, pressesBack }) {
		yield* click("Move");
		yield* click("Choose a list");
		expect(yield* dialogs()).toStrictEqual(["Move the note", "Lists"]);

		yield* pressesBack();
		expect(yield* dialogs()).toStrictEqual(["Move the note"]);

		yield* pressesBack();
		yield* outcomes([
			["dialogs", () => dialogs(), []],
			["in front", () => inFront(), true],
		]);
	},
);

nativeShell.it(
	"a dialog that ignores Escape holds back for as long as it is on the screen",
	[installed("Android", { login: "alice" })],
	function* ({ click, dialogs, inFront, pressesBack }) {
		yield* click("Upgrade");

		yield* pressesBack();

		yield* outcomes([
			["dialogs", () => dialogs(), ["Upgrade to go on"]],
			["in front", () => inFront(), true],
		]);
	},
);

nativeShell.it(
	"the host sends notifications to this phone for whoever is signed in on it, and to nobody's phone once she has signed out or bob's session was ended from elsewhere",
	[installed("Android", { account: "bob", login: "alice", notifications: "granted" })],
	function* ({ click, notifiedPhones, revokesSessions, signsIn }) {
		yield* outcomes([["alice's phones", () => notifiedPhones("alice"), ["phone-token-1"]]]);

		yield* click("Sign out");
		yield* outcomes([
			["alice's phones after she signed out", () => notifiedPhones("alice"), []],
			["bob's phones", () => notifiedPhones("bob"), []],
		]);

		yield* signsIn("bob");
		yield* outcomes([["bob's phones after he signed in", () => notifiedPhones("bob"), ["phone-token-1"]]]);

		yield* revokesSessions("bob");
		yield* outcomes([["bob's phones after his session was ended", () => notifiedPhones("bob"), []]]);
	},
);
