import { DateTime, Effect } from "effect";
import { MomentRecorder } from "@shivaedev/changes/isAhead.ts";
import { accountDays } from "#accountDays.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

// An open query that asks this runs again when the day is over.
export const today = Effect.fn("AccountClock.today")(function* (account: string) {
	const { boundsOfDay, dayOfMoment } = accountDays(yield* (yield* AccountPreferencesStore).get(account));
	const day = dayOfMoment(yield* DateTime.now);
	(yield* MomentRecorder)(boundsOfDay(day).end);
	return day;
});
