import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, phoneTabs } from "#test/tabbed/story.tsx";

const ROOM = "98px";
const NO_ROOM = "0px";

phoneTabs.it(
	"on Android, a dialog hides the bar at once until it closes, whoever draws it, and the page keeps the bar's room",
	[installed("Android")],
	function* ({ click, pressesBack, room, seen, selected }) {
		for (const button of ["Rename", "Menu", "Share"]) {
			yield* click(button);
			const steps = yield* seen();
			yield* outcomes([
				["bar", () => steps.at(-1), "no bar"],
				["room", () => room(), ROOM],
			]);

			yield* pressesBack();
			expect(yield* selected()).toBe("Notes");
		}
	},
);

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
	"on iOS 26, the bar fades out for a dialog and returns once the dialog has faded, and neither the page nor the dialog moves",
	[installed("iOS")],
	function* ({ click, fadeEnds, room, roomOfDialog, seen, selected }) {
		yield* click("Filter");
		expect((yield* seen()).at(-1)).toBe("the bar fades out");
		yield* outcomes([
			["page", () => room(), "83px"],
			["dialog", () => roomOfDialog(), "34px"],
		]);

		yield* click("Done");
		expect(yield* selected()).toBeUndefined();

		yield* fadeEnds();
		yield* outcomes([
			["selected", () => selected(), "Notes"],
			["page", () => room(), "83px"],
			["dialog", () => roomOfDialog(), "34px"],
		]);
	},
);

phoneTabs.it(
	"on iOS 26, the page and a dialog fit each side of the phone when the person turns it, also behind an open dialog",
	[installed("iOS")],
	function* ({ click, holdsSafeArea, room, roomOfDialog, turnsPhone }) {
		yield* turnsPhone();
		expect(yield* room()).toBe("64px");

		yield* turnsPhone();
		expect(yield* room()).toBe("83px");

		yield* click("Filter");
		yield* turnsPhone();
		yield* outcomes([
			["page", () => room(), "64px"],
			["dialog", () => roomOfDialog(), "20px"],
		]);

		yield* turnsPhone();
		yield* holdsSafeArea();
		yield* turnsPhone();
		expect(yield* roomOfDialog()).toBe("20px");
	},
);

for (const reportsTurn of ["before", "after"] as const) {
	phoneTabs.it(
		`on iOS 18, the page fits each side of the phone when the bar reports its height ${reportsTurn} the turn, also behind a dialog`,
		[installed("iOS", { iosVersion: 18, reportsTurn })],
		function* ({ click, fadeEnds, room, turnsPhone }) {
			yield* turnsPhone();
			expect(yield* room()).toBe("94px");

			yield* click("Filter");
			yield* turnsPhone();
			expect(yield* room()).toBe("108px");

			yield* turnsPhone();
			yield* click("Done");
			yield* fadeEnds();
			expect(yield* room()).toBe("94px");
		},
	);
}

phoneTabs.it(
	"on Android, the keyboard takes the place of the bar until it closes, also when the person turns the phone while they type",
	[installed("Android")],
	function* ({ closesKeyboard, opensKeyboard, room, selected, turnsPhone }) {
		yield* opensKeyboard("Search");
		yield* outcomes([
			["selected", () => selected(), undefined],
			["room", () => room(), NO_ROOM],
		]);

		yield* turnsPhone();
		expect(yield* selected()).toBeUndefined();

		yield* closesKeyboard();
		yield* outcomes([
			["selected", () => selected(), "Notes"],
			["room", () => room(), ROOM],
		]);
	},
);

phoneTabs.it(
	"on Android, a phone that turns and a window that gets lower keep the bar while nobody types",
	[installed("Android")],
	function* ({ lowersWindow, selected, turnsPhone }) {
		yield* turnsPhone();
		expect(yield* selected()).toBe("Notes");

		yield* lowersWindow();
		expect(yield* selected()).toBe("Notes");
	},
);

phoneTabs.it(
	"on iOS, the keyboard lies over the bar, so the bar stays, also when an iPad's window gets lower",
	[installed("iOS")],
	function* ({ lowersWindow, opensKeyboard, selected }) {
		yield* opensKeyboard("Search");
		expect(yield* selected()).toBe("Notes");

		yield* lowersWindow();
		expect(yield* selected()).toBe("Notes");
	},
);

for (const [system, before, without] of [
	["Android", ROOM, NO_ROOM],
	["iOS", "83px", "34px"],
] as const) {
	phoneTabs.it(
		`on ${system}, a screen without a bar hides it and its room, and the next one brings both back`,
		[installed(system)],
		function* ({ follow, room, selected }) {
			yield* follow("New note");
			yield* outcomes([
				["selected", () => selected(), undefined],
				["room", () => room(), without],
			]);

			yield* follow("Save");
			yield* outcomes([
				["selected", () => selected(), "Notes"],
				["room", () => room(), before],
			]);
		},
	);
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
