import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { installed, onTheWeb, phoneTabs } from "#test/tabbed/story.ts";

const { dark, light } = notes.parts.tabBar;
const NO_DISC = { background: "none", text: "#ff3b30" };
const WEB_TABS = ["Notes", "Tags & lists"];
const ICONS = [
	{ icon: "rect path", title: "Notes" },
	{ icon: "circle", title: "Tags & lists" },
];

const PHONES = [
	["Android", installed("Android"), light, "98px"],
	["iOS 18", installed("iOS", { iosVersion: 18 }), { ...light, background: `${light.background}, translucent` }, "108px"],
	["iOS 26, whose plugin reports no height for the bar", installed("iOS", { iosVersion: 26 }), { tint: light.tint }, "83px"],
] as const;

for (const [phone, running, colors, height] of PHONES) {
	phoneTabs.it(
		`on ${phone}, the phone draws the app's tabs in the app's colors with room for them, and the page draws none`,
		[running],
		function* ({ bar, room, webTabs }) {
			yield* outcomes([
				["bar", () => bar(), { badges: NO_DISC, colors, selected: "Notes", tabs: ICONS }],
				["room", () => room(), height],
				["web tabs", () => webTabs(), []],
			]);
		},
	);
}

for (const [where, running] of [
	["on the web", onTheWeb()],
	["in an app without the tabBar part", installed("Android", { part: "none" })],
] as const) {
	phoneTabs.it(
		`${where}, the page shows its own tabs, which work, and leaves no room`,
		[running],
		function* ({ bar, follow, heading, room, webTabs }) {
			yield* outcomes([
				["web tabs", () => webTabs(), WEB_TABS],
				["bar", () => bar(), undefined],
				["room", () => room(), "0px"],
			]);

			yield* follow("Tags & lists");

			expect(yield* heading()).toBe("Your tags");
		},
	);
}

for (const system of ["Android", "iOS"] as const) {
	phoneTabs.it(
		`on ${system}, a tap on a tab opens its screen, and a tap on the selected tab leads from a screen below it back to the tab's own`,
		[installed(system)],
		function* ({ follow, heading, selected, taps }) {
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
		},
	);
}

phoneTabs.it(
	"taps on the selected tab of its own screen add no page to go back from",
	[installed("Android")],
	function* ({ follow, heading, pressesBack, taps }) {
		yield* follow("Buy milk");
		yield* taps("Notes");
		yield* taps("Notes");
		yield* taps("Notes");
		expect(yield* heading()).toBe("Your notes");

		yield* pressesBack();

		expect(yield* heading()).toBe("Buy milk");
	},
);

phoneTabs.it(
	"a tap on the selected tab reaches an app that refuses to leave its screen, and loses nothing typed there",
	[installed("Android")],
	function* ({ enter, heading, selected, taps, typed }) {
		yield* taps("Tags & lists");
		yield* enter("New tag", "errands");

		yield* taps("Tags & lists");

		yield* outcomes([
			["heading", () => heading(), "Your tags"],
			["selected", () => selected(), "Tags & lists"],
			["text", () => typed("New tag"), "errands"],
		]);
	},
);

phoneTabs.it(
	"a second tap on a tab that the app has yet to open does not ask the app again",
	[installed("Android")],
	function* ({ enter, halfSecondPasses, refusals, taps }) {
		yield* taps("Tags & lists");
		yield* enter("New tag", "errands");

		yield* taps("Notes");
		yield* taps("Notes");
		expect(yield* refusals()).toBe("Refused 1");

		yield* halfSecondPasses();
		yield* taps("Notes");
		expect(yield* refusals()).toBe("Refused 2");
	},
);

phoneTabs.it(
	"on Android, an app whose project was generated before still draws its bar and opens its tabs, and hears of no tap on the selected one",
	[installed("Android", { project: "older" })],
	function* ({ follow, heading, taps }) {
		yield* taps("Tags & lists");
		yield* taps("Notes");
		expect(yield* heading()).toBe("Your notes");

		yield* follow("Buy milk");
		yield* taps("Notes");

		expect(yield* heading()).toBe("Buy milk");
	},
);

phoneTabs.it("a link in the page, back and a link from outside each move the selection", [installed("Android")], function* (notesApp) {
	yield* notesApp.follow("All tags");
	expect(yield* notesApp.selected()).toBe("Tags & lists");

	yield* notesApp.pressesBack();
	expect(yield* notesApp.selected()).toBe("Notes");

	yield* notesApp.opensLink("com.example.notes://tags");
	expect(yield* notesApp.selected()).toBe("Tags & lists");
});

phoneTabs.it(
	"a tap that the app refuses because of unsaved text goes back to the open screen after half a second, and works once the text is gone",
	[installed("Android")],
	function* ({ enter, halfSecondPasses, heading, selected, taps }) {
		yield* taps("Tags & lists");
		yield* enter("New tag", "errands");

		yield* taps("Notes");
		yield* outcomes([
			["selected at first", () => selected(), "Notes"],
			["heading", () => heading(), "Your tags"],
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

for (const [phone, running] of PHONES) {
	phoneTabs.it(`on ${phone.split(",")[0]}, a tab carries a number or a dot until there is nothing new`, [running], function* ({ badges, click }) {
		yield* click("Receive a tag");
		expect(yield* badges()).toStrictEqual({ background: "none", tabs: [undefined, "a dot"], text: "#ff3b30" });

		yield* click("Receive a note");
		yield* click("Receive a note");
		expect(yield* badges()).toStrictEqual({ background: "#ff3b30", tabs: ["2", "an empty badge"], text: "#ffffff" });

		yield* click("Read all");
		expect((yield* badges())?.tabs).toStrictEqual([undefined, undefined]);
	});
}

phoneTabs.it("the bar takes the colors of the page's theme and follows it", [installed("Android")], function* ({ bar, switchesTheme }) {
	expect((yield* bar())?.colors).toStrictEqual(light);

	yield* switchesTheme("dark");
	expect((yield* bar())?.colors).toStrictEqual({ background: dark.background, inactive: dark.inactive, tint: dark.tint });

	yield* switchesTheme("light");
	expect((yield* bar())?.colors).toStrictEqual(light);
});

phoneTabs.it(
	"on iOS 26, the bar's glass takes the page's theme rather than the phone's, and follows it",
	[installed("iOS")],
	function* ({ bar, switchesTheme }) {
		expect((yield* bar())?.colors).toStrictEqual({ glass: "light", tint: light.tint });

		yield* switchesTheme("dark");
		expect((yield* bar())?.colors).toStrictEqual({ glass: "dark", tint: dark.tint });

		yield* switchesTheme("light");
		expect((yield* bar())?.colors).toStrictEqual({ glass: "light", tint: light.tint });
	},
);

phoneTabs.it(
	"on iOS 26, an app whose project was generated before still draws its bar and follows the page's theme, with glass in the phone's theme",
	[installed("iOS", { project: "older" })],
	function* ({ bar, switchesTheme }) {
		yield* switchesTheme("dark");

		expect((yield* bar())?.colors).toStrictEqual({ glass: "the phone's theme", tint: dark.tint });
	},
);

phoneTabs.it("a number and a dot take the badge colors that the app declares for the theme", [installed("Android")], function* (notesApp) {
	const { badges, click, switchesTheme } = notesApp;
	yield* switchesTheme("dark");

	yield* click("Receive a tag");
	expect(yield* badges()).toStrictEqual({ background: "none", tabs: [undefined, "a dot"], text: dark.badge });

	yield* click("Receive a note");
	expect(yield* badges()).toStrictEqual({ background: dark.badge, tabs: ["1", "an empty badge"], text: dark.badgeText });
});

phoneTabs.it("an icon that loads after its screen reaches the bar", [installed("Android")], function* ({ bar, follow, iconsLoad }) {
	yield* follow("Old notes");
	expect((yield* bar())?.tabs).toStrictEqual([{ icon: "", title: "Archive" }]);

	yield* iconsLoad();

	expect((yield* bar())?.tabs).toStrictEqual([{ icon: "path", title: "Archive" }]);
});

phoneTabs.it(
	"while one screen moves in over another, the bar belongs to the new one, whatever the old one changes, until it is gone",
	[installed("Android")],
	function* ({ click, selected }) {
		yield* click("Slide");
		expect(yield* selected()).toBe("Tags & lists");

		yield* click("Receive a note");
		expect(yield* selected()).toBe("Tags & lists");

		yield* click("Slide");
		expect(yield* selected()).toBe("Notes");
	},
);
