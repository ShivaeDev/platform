import { expect } from "vitest";
import { notesStory } from "#test/notesStory.ts";

const TITLES = 0;
const KNEE = "Shopping for note 9";
const MILK = "Shopping for note 10";
const TRIP = "Packing for the trip";
const CATS = "Names for cats";

notesStory.it(
	"a press on a heading sorts by the value, another turns it around, and a note without words stays at the end",
	[],
	function* ({ column, order, sort }) {
		expect([column("Notes", TITLES), order("Notes")]).toStrictEqual([
			[MILK, KNEE, TRIP, CATS],
			["none", "none", "none"],
		]);

		yield* sort("Notes", "Words");
		expect([column("Notes", TITLES), order("Notes")]).toStrictEqual([
			[CATS, MILK, TRIP, KNEE],
			["none", "none", "ascending"],
		]);
		yield* sort("Notes", "Words");
		expect([column("Notes", TITLES), order("Notes")]).toStrictEqual([
			[TRIP, MILK, CATS, KNEE],
			["none", "none", "descending"],
		]);

		yield* sort("Notes", "Title");
		expect(column("Notes", TITLES)).toStrictEqual([CATS, TRIP, KNEE, MILK]);
	},
);

notesStory.it("in a sorted table a note moves when its words are counted, and a new one takes its place", [], function* ({ column, press, sort }) {
	yield* sort("Notes", "Words");
	yield* press("The knee note is counted");
	expect(column("Notes", TITLES)).toStrictEqual([CATS, MILK, TRIP, KNEE]);

	yield* press("Somebody adds a note");
	expect(column("Notes", TITLES)).toStrictEqual([CATS, MILK, "A better tent", TRIP, KNEE]);
});

notesStory.it(
	"a person narrows the table by words and by kind, is told when nothing is left, and gets everything back with one press",
	[],
	function* ({ column, enter, press, text, tick }) {
		yield* enter({ label: "Search" }, "NOTE");
		expect(column("Notes", TITLES)).toStrictEqual([MILK, KNEE]);

		yield* tick("Idea");
		expect(column("Notes", TITLES)).toStrictEqual([KNEE]);

		yield* enter({ label: "Search" }, "cats");
		expect(text()).toContain("Nothing matches.");

		yield* press("Show everything");
		expect(column("Notes", TITLES)).toStrictEqual([MILK, KNEE, TRIP, CATS]);
	},
);

notesStory.it(
	"ticking everything takes only the notes that match, and a note that somebody deletes is no longer among the ticked ones",
	[],
	function* ({ chosen, enter, press, tick, ticks }) {
		yield* enter({ label: "Search" }, "note");
		yield* tick("Choose all");
		yield* enter({ label: "Search" }, "");
		expect([chosen(), ticks("Notes")]).toStrictEqual(["milk, knee", 2]);

		yield* press("The shopping list is deleted");
		yield* tick("Choose Names for cats");
		expect([chosen(), ticks("Notes")]).toStrictEqual(["knee, cats", 2]);

		yield* tick("Choose Names for cats");
		expect(chosen()).toBe("knee");
	},
);

notesStory.it("a long table shows its first rows in groups and stays open while notes come in", [], function* ({ column, press }) {
	expect(column("Short list", TITLES)).toStrictEqual(["list 2", MILK, "idea 2", KNEE]);

	yield* press("Show 2 more");
	yield* press("Somebody adds a note");
	expect(column("Short list", TITLES)).toStrictEqual(["list 2", MILK, CATS, "idea 3", KNEE, TRIP, "A better tent"]);
});

notesStory.it("a table whose last note is deleted says what to do", [], function* ({ press, text }) {
	yield* press("All notes are deleted");
	expect(text()).toContain("Write your first note.");
});
