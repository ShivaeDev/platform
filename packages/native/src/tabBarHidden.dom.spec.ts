import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, phoneTabs } from "#test/tabbed/story.ts";

const ROOM = "at least 98px";
const NO_ROOM = "at least 0px";

for (const [whose, button] of [
	["the app draws", "Rename"],
	["the app keeps in the page while it is closed", "Menu"],
	["the browser draws", "Share"],
] as const) {
	phoneTabs.it(
		`a dialog ${whose} hides the bar until it closes, and the page keeps the bar's room`,
		[installed("Android")],
		function* ({ click, pressesBack, room, selected }) {
			expect(yield* selected()).toBe("Notes");

			yield* click(button);
			yield* outcomes([
				["selected", () => selected(), undefined],
				["room", () => room(), ROOM],
			]);

			yield* pressesBack();
			yield* outcomes([
				["selected", () => selected(), "Notes"],
				["room", () => room(), ROOM],
			]);
		},
	);
}

phoneTabs.it(
	"a dialog whose own menu is open, and which is hidden from screen readers for that time, keeps the bar away until it closes itself",
	[installed("Android")],
	function* ({ click, pressesBack, selected }) {
		yield* click("Move");
		yield* click("Choose a list");
		expect(yield* selected()).toBeUndefined();

		yield* pressesBack();
		expect(yield* selected()).toBeUndefined();

		yield* pressesBack();
		expect(yield* selected()).toBe("Notes");
	},
);

phoneTabs.it(
	"the bar is gone at once when Android's keyboard would lift it, and fades out behind a dialog",
	[installed("Android")],
	function* ({ click, closesKeyboard, opensKeyboard, seen }) {
		yield* opensKeyboard("Search");
		expect((yield* seen()).at(-1)).toBe("no bar");

		yield* closesKeyboard();
		yield* click("Rename");

		expect((yield* seen()).at(-1)).toBe("the bar fades out");
	},
);

phoneTabs.it("a dialog that fades out gives the bar back when the fade has ended", [installed("iOS")], function* ({ click, fadeEnds, selected }) {
	yield* click("Filter");
	yield* click("Done");
	expect(yield* selected()).toBeUndefined();

	yield* fadeEnds();

	expect(yield* selected()).toBe("Notes");
});

phoneTabs.it(
	"on Android, the keyboard would lift the bar, so the bar and its room go until the keyboard closes",
	[installed("Android")],
	function* ({ closesKeyboard, opensKeyboard, room, selected }) {
		yield* opensKeyboard("Search");
		yield* outcomes([
			["selected", () => selected(), undefined],
			["room", () => room(), NO_ROOM],
		]);

		yield* closesKeyboard();
		yield* outcomes([
			["selected", () => selected(), "Notes"],
			["room", () => room(), ROOM],
		]);
	},
);

phoneTabs.it(
	"on Android, the bar stays away when the person turns the phone while they type, and returns when the keyboard closes",
	[installed("Android")],
	function* ({ closesKeyboard, opensKeyboard, selected, turnsPhone }) {
		yield* opensKeyboard("Search");

		yield* turnsPhone();
		expect(yield* selected()).toBeUndefined();

		yield* closesKeyboard();
		expect(yield* selected()).toBe("Notes");
	},
);

phoneTabs.it("turning the phone without the keyboard leaves the bar", [installed("Android")], function* ({ selected, turnsPhone }) {
	yield* turnsPhone();

	expect(yield* selected()).toBe("Notes");
});

for (const [what, given, types] of [
	["a window that gets lower on Android while nobody types", installed("Android"), false],
	["a window that gets lower on an iPad while the person types", installed("iOS"), true],
] as const) {
	phoneTabs.it(`${what} leaves the bar`, [given], function* ({ lowersWindow, opensKeyboard, selected }) {
		if (types) {
			yield* opensKeyboard("Search");
		}

		yield* lowersWindow();

		expect(yield* selected()).toBe("Notes");
	});
}

phoneTabs.it("on iOS, the keyboard lies over the bar, so the phone keeps it", [installed("iOS")], function* ({ opensKeyboard, seen, selected }) {
	const before = yield* seen();

	yield* opensKeyboard("Search");

	yield* outcomes([
		["selected", () => selected(), "Notes"],
		["calls", () => seen(), before],
	]);
});

for (const [phone, running] of [
	["Android", installed("Android")],
	["iOS 18", installed("iOS", { iosVersion: 18 })],
] as const) {
	phoneTabs.it(`on ${phone}, a screen without a bar hides it and its room, and the next one brings both back`, [running], function* (notesApp) {
		const { follow, room, selected } = notesApp;
		const before = yield* room();

		yield* follow("New note");
		yield* outcomes([
			["selected", () => selected(), undefined],
			["room", () => room(), NO_ROOM],
		]);

		yield* follow("Save");
		yield* outcomes([
			["selected", () => selected(), "Notes"],
			["room", () => room(), before],
		]);
	});
}

phoneTabs.it(
	"the bar stays up from one screen with it to the next, and is drawn anew only when it has to show something else",
	[installed("Android")],
	function* ({ click, enter, follow, pressesBack, seen, taps }) {
		yield* enter("Search", "milk");
		yield* follow("Buy milk");
		yield* pressesBack();
		yield* taps("Tags & lists");
		yield* pressesBack();
		yield* click("Receive a note");

		expect(yield* seen()).toStrictEqual(["no bar", "Notes", "Notes", "Notes"]);
	},
);
