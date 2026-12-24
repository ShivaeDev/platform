import { DateTime, Effect, Schema } from "effect";
import { accountDays } from "#accountDays.ts";
import { LogicalDay } from "#server/account-clock/settings.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

export const decodeDay = Schema.decodeUnknownEffect(LogicalDay.pipe(Schema.decodeTo(Schema.DateTimeUtcFromString)));

export function dayRange(minutes: number) {
	return Effect.fn("AccountClock.dayRange")(function* (account: string, day: string) {
		const decoded = DateTime.formatIsoDateUtc(yield* decodeDay(day));
		return accountDays(yield* (yield* AccountPreferencesStore).get(account), minutes).boundsOfDay(decoded);
	});
}
