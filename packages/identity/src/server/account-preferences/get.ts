import { Effect } from "effect";
import type { AccountZones } from "#accountDays.ts";
import type { AccountPreferenceValues } from "#accountPreferenceValues.ts";
import { DayStart } from "#server/account-preferences/DayStart.ts";
import { PastZoneRows } from "#server/account-preferences/PastZoneRows.ts";
import { AccountPreferenceRows } from "#server/account-preferences/Rows.ts";

type Values = typeof AccountPreferenceValues.Type;

const DEFAULTS: Values = { locale: "en", timezone: "UTC", units: "metric" };

export const get = Effect.fn("AccountPreferencesStore.get")(function* (id: string) {
	const values = yield* (yield* AccountPreferenceRows).findById(id).pipe(
		Effect.map(({ locale, timezone, units }): Values => ({ locale, timezone, units })),
		Effect.catchTag("NoSuchElementError", () => Effect.succeed(DEFAULTS)),
	);
	// A change writes the past zone first and this reads it last, so no reader sees the new zone without the old one.
	const past = yield* (yield* PastZoneRows).findMany({ orderBy: { direction: "asc", field: "until" }, where: { account: id } });
	const preferences: Values & AccountZones = { ...values, dayStart: yield* DayStart, pastZones: past.map(({ until, zone }) => ({ until, zone })) };
	return preferences;
});
