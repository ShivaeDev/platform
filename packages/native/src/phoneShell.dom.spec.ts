import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const SITE = "https://notes.example.com";

nativeShell.it(
	"a signed-out start opens on sign-in, from which the page that explains the app is one link away",
	[installed("Android")],
	function* ({ follow, heading, path }) {
		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
		]);

		yield* follow("What is Notes?");

		expect(yield* heading()).toBe("What Notes does");
	},
);

for (const system of ["Android", "iOS"] as const) {
	nativeShell.it(
		`on ${system}, a link to the site that starts the app opens its page`,
		[installed(system, { link: `${SITE}/join/k7?from=alice#names`, login: "alice" })],
		function* ({ heading, path }) {
			yield* outcomes([
				["heading", () => heading(), "Join k7"],
				["path", () => path(), "/join/k7?from=alice#names"],
			]);
		},
	);

	nativeShell.it(
		`on ${system}, a signed-out person who starts the app with a link signs in and lands on its page`,
		[installed(system, { account: "alice", link: `${SITE}/join/k7` })],
		function* ({ heading, path, signsIn }) {
			expect(yield* heading()).toBe("Sign in");

			yield* signsIn("alice");

			yield* outcomes([
				["heading", () => heading(), "Join k7"],
				["path", () => path(), "/join/k7"],
			]);
		},
	);
}

nativeShell.it(
	"a link that arrives while the app runs opens its page, and back returns to where the person was",
	[installed("Android", { login: "alice" })],
	function* ({ heading, opensLink, pressesBack }) {
		yield* opensLink(`${SITE}/join/k7`);
		expect(yield* heading()).toBe("Join k7");

		yield* pressesBack();

		expect(yield* heading()).toBe("Your notes");
	},
);

nativeShell.it(
	"a link with the app's own scheme opens the page it names",
	[installed("iOS", { login: "alice" })],
	function* ({ heading, opensLink }) {
		yield* opensLink("com.example.notes://settings");

		expect(yield* heading()).toBe("Settings");
	},
);

for (const [what, link] of [
	["an undeclared page of the site", `${SITE}/settings`],
	["another site", "https://elsewhere.example/join/k7"],
	["another app's scheme", "com.example.reader://settings"],
] as const) {
	nativeShell.it(`a link to ${what} opens nothing`, [installed("Android", { login: "alice" })], function* ({ opensLink, path }) {
		yield* opensLink(link);

		expect(yield* path()).toBe("/");
	});
}

for (const system of ["Android", "iOS"] as const) {
	nativeShell.it(
		`on ${system}, a page that loads again stays where the person went after the last link, and no link is left in web storage`,
		[installed(system, { link: `${SITE}/reset-password?token=secret`, login: "alice" })],
		function* ({ follow, heading, opensLink, reloadsPage, webStorage }) {
			yield* opensLink("com.example.notes://settings");
			yield* follow("Your notes");

			yield* reloadsPage();

			yield* outcomes([
				["heading", () => heading(), "Your notes"],
				["web storage", () => webStorage(), expect.not.stringContaining("secret")],
			]);
		},
	);
}

nativeShell.it(
	"an app opened from its icon stays where the person went after a link when its page loads again",
	[installed("iOS", { login: "alice" })],
	function* ({ follow, heading, opensLink, reloadsPage }) {
		yield* opensLink("com.example.notes://settings");
		yield* follow("Your notes");

		yield* reloadsPage();

		expect(yield* heading()).toBe("Your notes");
	},
);

nativeShell.it(
	"a link to the page the person is on adds no page to go back from",
	[installed("Android", { login: "alice" })],
	function* ({ inFront, opensLink, pressesBack }) {
		yield* opensLink(`${SITE}/join/k7`);
		yield* opensLink(`${SITE}/join/k7`);

		yield* pressesBack();
		yield* pressesBack();

		expect(yield* inFront()).toBe(false);
	},
);

for (const [whose, button, dialog] of [
	["the app draws to ask before something is lost", "Delete all", "Delete every note?"],
	["the app draws", "Rename", "Rename the list"],
	["the app hides without taking it away", "Sort", "Sort the notes"],
	["the app fades out without taking it away", "Filter", "Filter the notes"],
	["the app makes invisible without taking it away", "Print", "Print the notes"],
	["the app moves off the screen and makes inert", "Menu", "Every list"],
	["the browser draws", "Share", "Share your notes"],
] as const) {
	nativeShell.it(
		`back closes a dialog ${whose} before it leaves the page`,
		[installed("Android", { login: "alice" })],
		function* ({ click, dialogs, follow, heading, pressesBack }) {
			yield* follow("Settings");
			yield* follow("Your notes");
			yield* click(button);
			expect(yield* dialogs()).toStrictEqual([dialog]);

			yield* pressesBack();
			yield* outcomes([
				["dialogs", () => dialogs(), []],
				["heading", () => heading(), "Your notes"],
			]);

			yield* pressesBack();
			expect(yield* heading()).toBe("Settings");
		},
	);
}

nativeShell.it(
	"back closes the menu of a dialog, which hides the dialog from screen readers, then the dialog, and only then leaves the page",
	[installed("Android", { login: "alice" })],
	function* ({ click, dialogs, follow, heading, pressesBack }) {
		yield* follow("Settings");
		yield* follow("Your notes");
		yield* click("Move");
		yield* click("Choose a list");
		expect(yield* dialogs()).toStrictEqual(["Move the note", "Lists"]);

		yield* pressesBack();
		expect(yield* dialogs()).toStrictEqual(["Move the note"]);

		yield* pressesBack();
		yield* outcomes([
			["dialogs", () => dialogs(), []],
			["heading", () => heading(), "Your notes"],
		]);

		yield* pressesBack();
		expect(yield* heading()).toBe("Settings");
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
	"back goes to the page before, and from the first one it leaves the app",
	[installed("Android", { login: "alice" })],
	function* ({ follow, heading, inFront, pressesBack }) {
		yield* follow("Settings");

		yield* pressesBack();
		yield* outcomes([
			["heading", () => heading(), "Your notes"],
			["in front", () => inFront(), true],
		]);

		yield* pressesBack();
		expect(yield* inFront()).toBe(false);
	},
);

nativeShell.it(
	"the system bars take the page's theme and follow it",
	[installed("Android", { login: "alice" })],
	function* ({ bars, switchesTheme }) {
		expect(yield* bars()).toBe("light");

		yield* switchesTheme("dark");
		expect(yield* bars()).toBe("dark");

		yield* switchesTheme("light");
		expect(yield* bars()).toBe("light");
	},
);
