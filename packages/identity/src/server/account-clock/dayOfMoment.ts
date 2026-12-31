import { type DateTime, Effect } from "effect";
import { MomentRecorder } from "@shivaedev/changes/isAhead.ts";
import { accountDays } from "#accountDays.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

export const dayOfMoment = Effect.fn("AccountClock.dayOfMoment")(function* (account: string, moment: DateTime.Utc) {
	const days = accountDays(yield* (yield* AccountPreferencesStore).get(account));
	const day = days.dayOfMoment(moment);
	// The moment may be now, and then the caller has asked for today in other words.
	(yield* MomentRecorder)(days.boundsOfDay(day).end);
	return day;
});
