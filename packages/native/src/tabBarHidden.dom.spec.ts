import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, phoneTabs } from "#test/tabbed/story.ts";

const ROOM = "98px";
const NO_ROOM = "0px";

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

for (const [system, what, hidden] of [
	["Android", "is gone at once, so it never lies over what comes next", "no bar"],
	["iOS", "fades out, because iOS would otherwise move the page", "the bar fades out"],
] as const) {
	phoneTabs.it(`on ${system}, the bar ${what}`, [installed(system)], function* ({ click, seen }) {
		yield* click("Rename");

		expect((yield* seen()).at(-1)).toBe(hidden);
	});
}

phoneTabs.it(
	"on iOS 26, a dialog that opens and closes moves neither the page nor itself, although the system's safe area changes with the bar",
	[installed("iOS")],
	function* ({ click, fadeEnds, room, roomOfDialog, selected }) {
		const before = { dialog: yield* roomOfDialog(), page: yield* room() };
		expect(before).toStrictEqual({ dialog: "34px", page: "83px" });

		yield* click("Filter");
		yield* outcomes([
			["selected", () => selected(), undefined],
			["page", () => room(), before.page],
			["dialog", () => roomOfDialog(), before.dialog],
		]);

		yield* click("Done");
		yield* fadeEnds();
		yield* outcomes([
			["selected", () => selected(), "Notes"],
			["page", () => room(), before.page],
			["dialog", () => roomOfDialog(), before.dialog],
		]);
	},
);

phoneTabs.it(
	"on iOS 26, the page and a dialog take the bar's height of each side when the person turns the phone, also behind an open dialog",
	[installed("iOS")],
	function* ({ click, fadeEnds, room, roomOfDialog, turnsPhone }) {
		yield* turnsPhone();
		expect(yield* room()).toBe("64px");

		yield* turnsPhone();
		yield* click("Filter");
		yield* turnsPhone();
		yield* outcomes([
			["page", () => room(), "64px"],
			["dialog", () => roomOfDialog(), "20px"],
		]);

		yield* click("Done");
		yield* fadeEnds();
		expect(yield* room()).toBe("64px");
	},
);

phoneTabs.it(
	"on iOS 26, a phone that first turns behind an open dialog keeps the room of the standing bar there, and takes the right one with the bar",
	[installed("iOS")],
	function* ({ click, fadeEnds, room, roomOfDialog, turnsPhone }) {
		yield* click("Filter");
		yield* turnsPhone();
		yield* outcomes([
			["page", () => room(), "69px"],
			["dialog", () => roomOfDialog(), "20px"],
		]);

		yield* click("Done");
		yield* fadeEnds();
		expect(yield* room()).toBe("64px");
	},
);

phoneTabs.it(
	"on iOS 26, a dialog takes the smaller safe area of the other side with the turn, before the phone has said it",
	[installed("iOS")],
	function* ({ click, holdsSafeArea, roomOfDialog, turnsPhone }) {
		yield* click("Filter");
		yield* holdsSafeArea();

		yield* turnsPhone();

		expect(yield* roomOfDialog()).toBe("20px");
	},
);

phoneTabs.it(
	"on iOS 26, a phone that does not say its safe area at first is asked again at the next change",
	[installed("iOS", { project: "late safe area" })],
	function* ({ click, room, roomOfDialog }) {
		yield* click("Filter");

		yield* outcomes([
			["page", () => room(), "83px"],
			["dialog", () => roomOfDialog(), "34px"],
		]);
	},
);

for (const reportsTurn of ["before", "with", "after"] as const) {
	phoneTabs.it(
		`on iOS 18, the room is right on each side of the phone when the bar reports its height ${reportsTurn} the turn, also behind a dialog`,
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

			yield* turnsPhone();
			expect(yield* room()).toBe("108px");
		},
	);
}

phoneTabs.it(
	"on iOS 26, an app whose project was generated before leaves the room that the browser gives it",
	[installed("iOS", { project: "older" })],
	function* ({ room, selected }) {
		yield* outcomes([
			["selected", () => selected(), "Notes"],
			["page", () => room(), "83px"],
		]);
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

for (const [phone, running, without] of [
	["Android", installed("Android"), NO_ROOM],
	["iOS 18", installed("iOS", { iosVersion: 18 }), "34px"],
	["iOS 26", installed("iOS"), "34px"],
] as const) {
	phoneTabs.it(`on ${phone}, a screen without a bar hides it and its room, and the next one brings both back`, [running], function* (notesApp) {
		const { follow, room, selected } = notesApp;
		const before = yield* room();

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
