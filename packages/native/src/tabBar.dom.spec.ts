import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { installed, onTheWeb, phoneTabs } from "#test/tabbed/story.ts";

const { dark, light } = notes.parts.tabBar;
const WEB_TABS = ["Notes", "Tags & lists"];
const ICONS = [
	{ icon: "rect path", title: "Notes" },
	{ icon: "circle", title: "Tags & lists" },
];

const PHONES = [
	["Android", installed("Android"), light, 98],
	["iOS 18", installed("iOS", { iosVersion: 18 }), { ...light, background: `${light.background}, translucent` }, 108],
	["iOS 26, whose plugin reports no height for the bar", installed("iOS", { iosVersion: 26 }), { tint: light.tint }, 0],
] as const;

for (const [phone, running, colors, height] of PHONES) {
	phoneTabs.it(
		`on ${phone}, the phone draws the app's tabs in the app's colors with room for them, and the page draws none`,
		[running],
		function* ({ bar, room, webTabs }) {
			yield* outcomes([
				["bar", () => bar(), { colors, selected: "Notes", tabs: ICONS }],
				["room", () => room(), `at least ${height}px`],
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
				["room", () => room(), "at least 0px"],
			]);

			yield* follow("Tags & lists");

			expect(yield* heading()).toBe("Your tags");
		},
	);
}

for (const system of ["Android", "iOS"] as const) {
	phoneTabs.it(
		`on ${system}, a tap on a tab opens its screen, and a tap on the selected tab leaves the person where they are`,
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
				["heading", () => heading(), "Buy milk"],
				["selected", () => selected(), "Notes"],
			]);
		},
	);
}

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
	phoneTabs.it(`on ${phone.split(",")[0]}, a tab carries a number or a mark until there is nothing new`, [running], function* ({ bar, click }) {
		yield* click("Receive a note");
		yield* click("Receive a note");
		expect((yield* bar())?.tabs.map(({ badge }) => badge)).toStrictEqual(["2", "a mark"]);

		yield* click("Read all");

		expect((yield* bar())?.tabs.map(({ badge }) => badge)).toStrictEqual([undefined, undefined]);
	});
}

phoneTabs.it("the bar takes the colors of the page's theme and follows it", [installed("Android")], function* ({ bar, switchesTheme }) {
	expect((yield* bar())?.colors).toStrictEqual(light);

	yield* switchesTheme("dark");
	expect((yield* bar())?.colors).toStrictEqual(dark);

	yield* switchesTheme("light");
	expect((yield* bar())?.colors).toStrictEqual(light);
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
