import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { installed, onTheWeb, phoneTabs } from "#test/tabbed/story.tsx";

const { dark, light } = notes.parts.tabBar;
const DOT = { background: "none", tabs: [undefined, "a dot"] };
const NOTHING_NEW = { background: "none", tabs: [undefined, undefined], text: "#ff3b30" };
const TABS = [
	{ icon: "rect path", title: "Notes" },
	{ icon: "circle", title: "Tags & lists" },
];

for (const [phone, running, colors, height] of [
	["Android", installed("Android"), light, "98px"],
	["iOS 18", installed("iOS", { iosVersion: 18 }), { ...light, background: `${light.background}, translucent` }, "108px"],
	["iOS 26", installed("iOS"), { glass: "light", tint: light.tint }, "83px"],
] as const) {
	phoneTabs.it(
		`on ${phone}, the app's tabs are the phone's own: they open their screens, lead back to them and say what is new`,
		[running],
		function* ({ badges, bar, click, follow, heading, room, selected, taps, webTabs }) {
			yield* outcomes([
				["colors", () => bar(), { colors, selected: "Notes", tabs: TABS }],
				["room", () => room(), height],
				["tabs in the page", () => webTabs(), []],
			]);

			yield* taps("Tags & lists");
			yield* outcomes([
				["heading", () => heading(), "Your tags"],
				["selected", () => selected(), "Tags & lists"],
			]);

			yield* taps("Notes");
			yield* follow("Buy milk");
			yield* taps("Notes");
			yield* outcomes([
				["heading", () => heading(), "Your notes"],
				["selected", () => selected(), "Notes"],
			]);

			yield* click("Receive a tag");
			expect(yield* badges()).toStrictEqual({ ...DOT, text: "#ff3b30" });

			yield* click("Receive a note");
			yield* click("Receive a note");
			expect(yield* badges()).toStrictEqual({ background: "#ff3b30", tabs: ["2", "an empty badge"], text: "#ffffff" });

			yield* click("Read all");
			expect(yield* badges()).toStrictEqual(NOTHING_NEW);
		},
	);
}

phoneTabs.it("on the web, the page shows its own tabs, which work, and leaves no room", [onTheWeb()], function* (notesApp) {
	const { bar, follow, heading, room, webTabs } = notesApp;
	yield* outcomes([
		["web tabs", () => webTabs(), ["Notes", "Tags & lists"]],
		["bar", () => bar(), undefined],
		["room", () => room(), "0px"],
	]);

	yield* follow("Tags & lists");

	expect(yield* heading()).toBe("Your tags");
});

phoneTabs.it(
	"a tab does not take the person away from unsaved text, and opens once the text is gone",
	[installed("Android")],
	function* ({ enter, halfSecondPasses, heading, refusals, selected, taps, typed }) {
		yield* taps("Tags & lists");
		yield* enter("New tag", "errands");

		yield* taps("Tags & lists");
		yield* taps("Notes");
		yield* taps("Notes");
		yield* outcomes([
			["asked", () => refusals(), "Refused 1"],
			["heading", () => heading(), "Your tags"],
			["text", () => typed("New tag"), "errands"],
		]);

		yield* halfSecondPasses();
		expect(yield* selected()).toBe("Tags & lists");

		yield* enter("New tag", "");
		yield* taps("Notes");
		yield* halfSecondPasses();
		yield* outcomes([
			["selected", () => selected(), "Notes"],
			["heading", () => heading(), "Your notes"],
		]);
	},
);

phoneTabs.it(
	"the selection follows a link in the page, back and a link from outside, and taps on the selected tab add nothing to go back from",
	[installed("Android")],
	function* ({ follow, heading, opensLink, pressesBack, selected, tapsTab }) {
		yield* follow("All tags");
		expect(yield* selected()).toBe("Tags & lists");

		yield* pressesBack();
		expect(yield* selected()).toBe("Notes");

		yield* follow("Buy milk");
		yield* tapsTab("Notes");
		yield* tapsTab("Notes");
		yield* tapsTab("Notes");
		yield* pressesBack();
		expect(yield* heading()).toBe("Buy milk");

		yield* opensLink("com.example.notes://tags", "open");
		expect(yield* selected()).toBe("Tags & lists");
	},
);

phoneTabs.it(
	"a tap that meets a change on its way to the phone keeps its tab",
	[installed("Android")],
	function* ({ barAnswersLate, barHoldsNextCall, heading, selected, switchesTheme, taps }) {
		yield* barHoldsNextCall();
		yield* switchesTheme("dark");
		yield* taps("Tags & lists");

		yield* barAnswersLate();

		yield* outcomes([
			["heading", () => heading(), "Your tags"],
			["selected", () => selected(), "Tags & lists"],
		]);
	},
);

for (const [system, inLight, inDark] of [
	["Android", light, { background: dark.background, inactive: dark.inactive, tint: dark.tint }],
	["iOS", { glass: "light", tint: light.tint }, { glass: "dark", tint: dark.tint }],
] as const) {
	phoneTabs.it(
		`on ${system}, the bar and its badges follow the page's theme, not the phone's`,
		[installed(system)],
		function* ({ badges, bar, click, switchesTheme }) {
			yield* click("Receive a tag");
			yield* switchesTheme("dark");
			yield* outcomes([
				["bar", () => bar(), { colors: inDark }],
				["badges", () => badges(), { ...DOT, text: dark.badge }],
			]);

			yield* click("Receive a note");
			expect(yield* badges()).toStrictEqual({ background: dark.badge, tabs: ["1", "an empty badge"], text: dark.badgeText });

			yield* switchesTheme("light");
			expect((yield* bar())?.colors).toStrictEqual(inLight);
		},
	);
}

phoneTabs.it(
	"on Android, an app whose project was generated before still draws its bar and opens its tabs",
	[installed("Android", { project: "older" })],
	function* ({ heading, taps }) {
		yield* taps("Tags & lists");

		expect(yield* heading()).toBe("Your tags");
	},
);

phoneTabs.it(
	"on iOS, an app whose project was generated before still draws its bar in the page's colors",
	[installed("iOS", { project: "older" })],
	function* ({ bar, switchesTheme }) {
		yield* switchesTheme("dark");

		expect((yield* bar())?.colors).toStrictEqual({ glass: "the phone's theme", tint: dark.tint });
	},
);

phoneTabs.it("an icon that loads after its screen reaches the bar", [installed("Android")], function* ({ bar, follow, iconsLoad }) {
	yield* follow("Old notes");
	yield* iconsLoad();

	expect((yield* bar())?.tabs).toStrictEqual([{ icon: "path", title: "Archive" }]);
});

phoneTabs.it(
	"while one screen moves in over another, the bar belongs to the new one until it is gone",
	[installed("Android")],
	function* ({ click, selected }) {
		yield* click("Slide");
		yield* click("Receive a note");
		expect(yield* selected()).toBe("Tags & lists");

		yield* click("Slide");
		expect(yield* selected()).toBe("Notes");
	},
);
