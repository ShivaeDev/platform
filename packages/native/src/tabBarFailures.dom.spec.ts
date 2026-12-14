import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, phoneTabs } from "#test/tabbed/story.ts";

const WEB_TABS = ["Notes", "Tags & lists"];
const NO_ROOM = "0px";

for (const broken of ["refuses", "silent"] as const) {
	phoneTabs.it(
		`a bar whose plugin ${broken === "silent" ? "stays silent" : "refuses every call"} leaves the page its own tabs, which work from the start`,
		[installed("Android", { broken })],
		function* ({ fiveSecondsPass, follow, heading, webTabs }) {
			expect(yield* webTabs()).toStrictEqual(WEB_TABS);

			yield* fiveSecondsPass();
			yield* follow("Tags & lists");

			yield* outcomes([
				["web tabs", () => webTabs(), WEB_TABS],
				["heading", () => heading(), "Your tags"],
			]);
		},
	);
}

phoneTabs.it(
	"a bar that falls silent gives the tabs back to the page after five seconds, and draws them again when the person comes back to a working one",
	[installed("Android")],
	function* ({ barRecovers, barStops, fiveSecondsPass, follow, resumes, room, selected, webTabs }) {
		yield* barStops("silent");
		yield* follow("All tags");
		expect(yield* webTabs()).toStrictEqual([]);

		yield* fiveSecondsPass();
		yield* outcomes([
			["web tabs", () => webTabs(), WEB_TABS],
			["room", () => room(), NO_ROOM],
		]);

		yield* barRecovers();
		yield* resumes();
		yield* outcomes([
			["web tabs", () => webTabs(), []],
			["selected", () => selected(), "Tags & lists"],
		]);
	},
);

phoneTabs.it(
	"a bar that takes a call too late is taken away again, because the page shows its own tabs by then",
	[installed("Android")],
	function* ({ barAnswersLate, barHoldsNextCall, fiveSecondsPass, follow, selected, webTabs }) {
		yield* barHoldsNextCall();
		yield* follow("All tags");
		yield* fiveSecondsPass();

		yield* barAnswersLate();

		yield* outcomes([
			["web tabs", () => webTabs(), WEB_TABS],
			["selected", () => selected(), undefined],
		]);
	},
);

phoneTabs.it(
	"a bar that failed is tried again at the next return to the app, and not because of an earlier one",
	[installed("Android")],
	function* ({ barAnswersLate, barHoldsNextCall, fiveSecondsPass, follow, resumes, webTabs }) {
		yield* resumes();
		yield* barHoldsNextCall();
		yield* follow("All tags");
		yield* fiveSecondsPass();

		yield* barAnswersLate();
		expect(yield* webTabs()).toStrictEqual(WEB_TABS);

		yield* resumes();
		expect(yield* webTabs()).toStrictEqual([]);
	},
);

phoneTabs.it(
	"the bar of a page that loaded again goes when the next page opens on a screen without one",
	[installed("Android", { left: "Notes", link: "com.example.notes://draft" })],
	function* ({ heading, selected }) {
		yield* outcomes([
			["heading", () => heading(), "New note"],
			["selected", () => selected(), undefined],
		]);
	},
);

phoneTabs.it("an app that ends takes its bar and the bar's room with it", [installed("Android")], function* ({ closes, room, selected }) {
	expect(yield* selected()).toBe("Notes");

	yield* closes();

	yield* outcomes([
		["selected", () => selected(), undefined],
		["room", () => room(), NO_ROOM],
	]);
});

phoneTabs.it(
	"an app that ends on an iPhone leaves nothing of the bar in the page, also when the phone turns later",
	[installed("iOS")],
	function* ({ closes, leftInPage, turnsPhone }) {
		yield* closes();
		yield* turnsPhone();
		yield* turnsPhone();

		expect(yield* leftInPage()).toStrictEqual({ elements: [], style: "" });
	},
);
