import { DateTime, Effect } from "effect";
import { boundary } from "#server/account-clock/boundary.ts";

export const dayBounds = Effect.fn("AccountClock.dayBounds")(function* (day: DateTime.Utc, timeZone: DateTime.TimeZone, minutes: number) {
	const next = DateTime.formatIsoDateUtc(DateTime.add(day, { days: 1 }));
	return { end: yield* boundary(next, timeZone, minutes), start: yield* boundary(DateTime.formatIsoDateUtc(day), timeZone, minutes) };
});
