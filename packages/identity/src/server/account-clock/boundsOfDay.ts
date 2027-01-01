import { Effect } from "effect";
import { accountDays } from "#accountDays.ts";
import type { Day } from "#day.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

export const boundsOfDay = Effect.fn("AccountClock.boundsOfDay")(function* (account: string, day: Day) {
	return accountDays(yield* (yield* AccountPreferencesStore).get(account)).boundsOfDay(day);
});
