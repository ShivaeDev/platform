import { DateTime, Effect } from "effect";
import { MomentRecorder } from "@shivaedev/changes/isAhead.ts";
import { accountDays, type TimeZoneNamedOrAccountZones } from "#accountDays.ts";

// An open query that asks this runs again when the day is over.
export const todayIn = Effect.fn("Identity.todayIn")(function* (zones: TimeZoneNamedOrAccountZones) {
	const { boundsOfDay, dayOfMoment } = accountDays(zones);
	const day = dayOfMoment(yield* DateTime.now);
	(yield* MomentRecorder)(boundsOfDay(day).end);
	return day;
});
