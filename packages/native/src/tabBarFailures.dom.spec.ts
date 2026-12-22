import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, phoneTabs } from "#test/tabbed/story.tsx";

const WEB_TABS = ["Notes", "Tags & lists"];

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
	"a bar that takes a call too late gives the tabs to the page and goes away, and draws them again when the person next comes back",
	[installed("Android")],
	function* ({ barAnswersLate, barHoldsNextCall, fiveSecondsPass, follow, resumes, room, selected, webTabs }) {
		yield* resumes();
		yield* barHoldsNextCall();
		yield* follow("All tags");
		yield* fiveSecondsPass();

		yield* barAnswersLate();
		yield* outcomes([
			["web tabs", () => webTabs(), WEB_TABS],
			["room", () => room(), "0px"],
		]);
		expect(yield* selected()).toBeUndefined();

		yield* resumes();
		yield* outcomes([
			["web tabs", () => webTabs(), []],
			["selected", () => selected(), "Tags & lists"],
		]);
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
