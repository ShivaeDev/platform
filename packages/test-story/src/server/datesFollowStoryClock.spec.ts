import { Effect } from "effect";
import { atLeast } from "#server/outcomeMatchers.ts";
import { outcomes } from "#server/outcomes.ts";
import { controlledDate, STORY_INSTANT } from "#test/controlledDate.ts";

const PINNED = "2030-01-01T00:00:00.000Z";

controlledDate.it(
	"JavaScript dates follow the story's clock, or the given time, inside withControlledDate and nowhere else",
	[],
	function* ({ aDayPasses, datesInside, datesInsideAt, yearOutside }) {
		yield* outcomes([
			["before", () => datesInside(), { nextSecond: "2001-10-17T12:34:57.000Z", now: STORY_INSTANT }],
			["a day later", () => Effect.andThen(aDayPasses(), datesInside), { nextSecond: "2001-10-18T12:34:57.000Z", now: "2001-10-18T12:34:56.000Z" }],
			["at a given time", () => datesInsideAt(PINNED), { nextSecond: "2030-01-01T00:00:01.000Z", now: PINNED }],
			["the year outside", () => yearOutside(), atLeast(2026)],
		]);
	},
);
