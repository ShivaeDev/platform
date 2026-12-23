import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { conflicts, readingsExist } from "#test/conflicts.ts";

conflicts.it(
	"a meter reading with a two-part key is read, changed and deleted alone",
	[
		readingsExist([
			["meter", 1, 52],
			["meter", 2, 53],
			["meter", 3, 54],
			["other", 1, 55],
		]),
	],
	function* ({ deleteReading, findReadingWithoutSequence, insertReadingOrIgnore, reading, readings, updateReading, upsertReading }) {
		yield* outcomes([
			["read", () => reading("meter", 2), "meter/2: 53 original"],
			["read by half a key", () => findReadingWithoutSequence(), "failed with a schema error at sequence"],
			["insertOrIgnore of a stored key", () => insertReadingOrIgnore("meter", 1, 99), "ignored"],
			["upsert of the amount", () => upsertReading("meter", 2, 60, "new"), "updated meter/2: 60 original"],
			["update", () => updateReading("meter", 1, 80), "succeeded"],
			["delete", () => deleteReading("meter", 3), "succeeded"],
			["readings", () => readings(), ["meter/1: 80 original", "meter/2: 60 original", "other/1: 55 original"]],
		]);
	},
);
