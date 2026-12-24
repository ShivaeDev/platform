import { Cron, DateTime, Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { withControlledDate } from "#server/adapters/withControlledDate.ts";
import { storyKit } from "#server/storyKit.ts";

export const STORY_INSTANT = "2001-10-17T12:34:56.000Z";

const EVERY_SECOND = Cron.parseUnsafe("* * * * * *", "UTC");

// Effect's own unsafe readers stand in for a library outside the runtime: DateTime.nowUnsafe reads Date.now() and Cron.next constructs new Date().
function readJavaScriptDates() {
	return Effect.sync(() => {
		const now = DateTime.nowUnsafe();
		return {
			nextSecond: Cron.next(EVERY_SECOND).toISOString(),
			now: DateTime.formatIso(now),
			wholeMilliseconds: Number.isInteger(DateTime.toEpochMillis(now)),
		};
	});
}

export const controlledDate = storyKit({
	clock: DateTime.makeUnsafe(STORY_INSTANT),
	create: () => ({}),
	name: "controlled JavaScript Date",
	stages: [],
	verbs: (_state, story) => ({
		aDayPasses: () => {
			story.tell("a day passes on the story's clock");
			return TestClock.adjust("1 day");
		},
		aFractionPasses: () => {
			story.tell("a quarter of a millisecond passes on the story's clock, as after a jittered wait");
			return TestClock.adjust("250 micros");
		},
		datesInside: () => {
			story.tell("a library reads JavaScript dates inside withControlledDate");
			return withControlledDate(readJavaScriptDates());
		},
		datesInsideAt: (instant: string) => {
			story.tell(`a library reads JavaScript dates inside withControlledDate pinned to ${instant}`);
			return withControlledDate(readJavaScriptDates(), () => DateTime.toEpochMillis(DateTime.makeUnsafe(instant)));
		},
		yearOutside: () => {
			story.tell("code reads the JavaScript date after withControlledDate has returned");
			return Effect.sync(() => DateTime.getPartUtc(DateTime.nowUnsafe(), "year"));
		},
	}),
});
