import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { tableStory } from "#test/tableStory.ts";

const DATES = 1;
const [EARLY, MIDDLE, LATE] = ["2026-12-09", "2026-12-11", "2026-12-30"];

tableStory.it(
	"times, durations and drawn states sort by what they mean to a person, and a third press gives back the page's order",
	[],
	function* ({ column, sort }) {
		function dates() {
			return column("Runs", DATES);
		}
		yield* outcomes([
			["by start", () => sort("Runs", "Started"), undefined],
			["earliest first", dates, [EARLY, MIDDLE, LATE]],
			["by length", () => sort("Runs", "Took (30 days)"), undefined],
			["shortest first", dates, [EARLY, MIDDLE, LATE]],
			["by state", () => sort("Runs", "State"), undefined],
			["Failed, Passed, Waits for you", dates, [MIDDLE, EARLY, LATE]],
			["turned around", () => sort("Runs", "State"), undefined],
			["Waits for you, Passed, Failed", dates, [LATE, EARLY, MIDDLE]],
			["a third press", () => sort("Runs", "State"), undefined],
			["as the page gave them", dates, [LATE, EARLY, MIDDLE]],
		]);
	},
);

tableStory.it("an order stays while there are no rows and when its heading changes", [], function* ({ column, press, sort }) {
	yield* sort("Runs", "Took (30 days)");
	yield* press("Last 0 days");
	yield* press("Last 7 days");
	expect(column("Runs", DATES)).toStrictEqual([EARLY, MIDDLE, LATE]);
});

tableStory.it("a person picks rows by each text of a list, and those without one by the words for that", [], function* ({ choices, column, tick }) {
	expect(choices()).toStrictEqual(["nightly", "No tags", "slow"]);

	yield* tick("slow");
	yield* tick("No tags");
	expect(column("Runs", DATES)).toStrictEqual([EARLY, MIDDLE]);
});

tableStory.it(
	"what a person did in a cell moves with its row, though two rows and two columns have the same name",
	[],
	function* ({ column, retry, sort }) {
		yield* retry(0);
		yield* sort("Runs", "Started");
		expect(column("Runs", 5)).toStrictEqual(["Retried 0", "Retried 0", "Retried 1"]);
	},
);

tableStory.it("a table whose page has a fault says so, and the others stay", [], function* ({ column, press, text }) {
	yield* press("Last 7 days");
	expect(text()).toContain("This table can't be shown.");
	expect(column("Runs", DATES)).toStrictEqual([LATE, EARLY, MIDDLE]);
});
