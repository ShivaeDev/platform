import { expect } from "vitest";
import { tableStory } from "#test/tableStory.ts";

tableStory.it(
	"the file holds every row, also those behind “Show all”, each with its group, and no column without a heading",
	[],
	function* ({ downloaded, enter, press }) {
		yield* enter({ label: "Search" }, "Idea");
		yield* press("Save 4 rows for Excel");

		expect(yield* downloaded()).toStrictEqual([
			["Title", "Group"],
			["Shopping for note 10", "List"],
			["Shopping for note 9", "Idea"],
			["Packing for the trip", "Idea"],
			["Names for cats", "List"],
		]);
	},
);

tableStory.it(
	"a file holds the rows that she searched for, and not one that somebody adds while it is made",
	[],
	function* ({ downloaded, enter, press }) {
		yield* enter({ label: "Search" }, "Idea");
		yield* press("Save 2 rows for Excel");
		yield* press("Somebody adds a note");

		expect(yield* downloaded()).toStrictEqual([
			["Title", "Kind", "Words"],
			["Shopping for note 9", "Idea"],
			["Packing for the trip", "Idea"],
		]);
	},
);
