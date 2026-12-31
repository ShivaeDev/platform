import { DateTime, Effect } from "effect";
import { hasPassed } from "@shivaedev/changes/hasPassed.ts";
import { accountDays } from "#accountDays.ts";
import { addDays } from "#day.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

// An open query that asks this runs again when the day is over, because hasPassed says so.
export const today = Effect.fn("AccountClock.today")(function* (account: string) {
	const { boundsOfDay, dayOfMoment } = accountDays(yield* (yield* AccountPreferencesStore).get(account));
	let day = dayOfMoment(yield* DateTime.now);
	while (yield* hasPassed(boundsOfDay(day).end)) {
		day = addDays(day, 1);
	}
	return day;
});
