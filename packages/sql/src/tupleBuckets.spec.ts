import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { diaryReaders, readsLatestPerDay, tupleBuckets } from "#test/tupleBuckets.ts";

tupleBuckets.it("an entry wakes the readers of its owner and its day", [diaryReaders()], function* ({ wokenByDelete, wokenByEdit, wokenByEntry }) {
	yield* outcomes([
		["alice writes for day 1", () => wokenByEntry("alice", 1), ["alice", "alice day 1"]],
		["alice writes for day 2", () => wokenByEntry("alice", 2), ["alice", "alice day 2"]],
		["bob writes for day 1", () => wokenByEntry("bob", 1), ["bob day 1"]],
		["alice writes without a day", () => wokenByEntry("alice", null), ["alice"]],
		["alice edits day 1", () => wokenByEdit(1, "edited"), ["alice", "alice day 1"]],
		["alice moves it to day 2", () => wokenByEdit(2, "edited"), ["alice", "alice day 1", "alice day 2"]],
		["alice takes the day away", () => wokenByEdit(null, "edited"), ["alice", "alice day 2"]],
		["alice sets day 1 again", () => wokenByEdit(1, "edited"), ["alice", "alice day 1"]],
		["alice deletes it", () => wokenByDelete(), ["alice", "alice day 1"]],
	]);
});

const LATEST = "alice's latest entry for day 1 or without a day";

tupleBuckets.it(
	"a reader of a day or no day hears an edit of the entry without a day",
	[readsLatestPerDay(LATEST, { day: { in: [1, null] }, ownerId: "alice" })],
	function* ({ wokenByEntry }) {
		expect(yield* wokenByEntry("alice", null)).toStrictEqual([LATEST]);
	},
);
