import { DateTime, Effect } from "effect";
import { accountDays } from "#accountDays.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

export function logicalDay(minutes: number) {
	return Effect.fn("AccountClock.logicalDay")(function* (account: string, instant?: DateTime.Utc) {
		const now = instant ?? (yield* DateTime.now);
		return accountDays(yield* (yield* AccountPreferencesStore).get(account), minutes).dayOfMoment(now);
	});
}
