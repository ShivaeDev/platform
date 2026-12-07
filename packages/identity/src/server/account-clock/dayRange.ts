import { Effect, Schema } from "effect";
import { dayBounds } from "#server/account-clock/dayBounds.ts";
import { LogicalDay } from "#server/account-clock/settings.ts";
import { zone } from "#server/account-clock/zone.ts";

export const decodeDay = Schema.decodeUnknownEffect(LogicalDay.pipe(Schema.decodeTo(Schema.DateTimeUtcFromString)));

export function dayRange(minutes: number) {
	return Effect.fn("AccountClock.dayRange")(function* (account: string, day: string) {
		return yield* dayBounds(yield* decodeDay(day), yield* zone(account), minutes);
	});
}
