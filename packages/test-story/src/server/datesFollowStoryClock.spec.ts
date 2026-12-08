import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { controlledDate, STORY_INSTANT } from "#test/controlledDate.ts";

const AFTER_STORY_INSTANT = "2001-10-17T12:34:57.000Z";
const DAY_LATER = "2001-10-18T12:34:56.000Z";
const AFTER_DAY_LATER = "2001-10-18T12:34:57.000Z";
const PINNED = "2030-01-01T00:00:00.000Z";
const AFTER_PINNED = "2030-01-01T00:00:01.000Z";

controlledDate.it(
	"Date.now and new Date read the story's clock inside withControlledDate and follow it as a day passes",
	[],
	function* ({ aDayPasses, datesInside }) {
		yield* outcomes([
			["before", () => datesInside(), { nextSecond: AFTER_STORY_INSTANT, now: STORY_INSTANT }],
			["a day later", () => Effect.andThen(aDayPasses(), datesInside), { nextSecond: AFTER_DAY_LATER, now: DAY_LATER }],
		]);
	},
);

controlledDate.it("withControlledDate reads the given now instead of the story's clock", [], function* ({ datesInsideAt }) {
	expect(yield* datesInsideAt(PINNED)).toStrictEqual({ nextSecond: AFTER_PINNED, now: PINNED });
});

controlledDate.it("JavaScript Date reads wall time again once withControlledDate returns", [], function* ({ datesInside, yearOutside }) {
	yield* datesInside();

	expect(yield* yearOutside()).not.toBe(new Date(STORY_INSTANT).getUTCFullYear());
});
