import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sessionSweep } from "#test/sessionSweepStory.ts";

sessionSweep.it(
	"what somebody deleted is still in the database after 29 days, and the worker has erased it after 31",
	[],
	function* ({ daysPass, deletesList, storedLists }) {
		yield* deletesList("Films");
		yield* daysPass(29);
		yield* outcomes([["the lists in the database", () => storedLists(), ["Films"]]]);

		yield* daysPass(2);

		yield* outcomes([["the lists in the database", () => storedLists(), []]]);
	},
);
