import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { refusalOf } from "#test/attempt.ts";
import { portalScreen } from "#test/portalScreen.tsx";

const SHEET = { name: "News sheet", role: "dialog" } as const;

portalScreen.it(
	"settling and dialog reach a sheet that the page renders outside its own root",
	[],
	function* ({ click, deliver, dialog, startSettling }) {
		yield* click({ name: "Load news", role: "button" });
		const settled = yield* startSettling();
		yield* deliver("Today's news");
		yield* settled;

		yield* outcomes([
			["the sheet by name", () => dialog(SHEET).text("p"), "Today's news"],
			["the sheet by selector", () => dialog('[aria-label="News sheet"]').text(), "Today's news"],
			[
				"a dialog that is not open",
				() => refusalOf(() => dialog({ name: "Preferences", role: "dialog" }).text()),
				'threw: The screen has 0 dialogs for dialog named "Preferences".',
			],
		]);
	},
);

portalScreen.it("she undoes what a notice at the end of the page tells her", [], function* ({ click, text }) {
	yield* click({ name: "Undo", role: "button" });

	expect(text("[aria-live] > p")).toBe("The news is back");
});
