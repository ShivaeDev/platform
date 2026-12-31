import { Effect } from "effect";
import type { AccountZones, TimeOfDay } from "#accountDays.ts";
import type { AccountPreferenceValues } from "#accountPreferenceValues.ts";
import { PastZoneRows } from "#server/account-preferences/PastZoneRows.ts";
import { AccountPreferenceRows } from "#server/account-preferences/Rows.ts";
import { providerFailure } from "#server/providerFailure.ts";

type Values = typeof AccountPreferenceValues.Type;

const DEFAULTS: Values = { locale: "en", timezone: "UTC", units: "metric" };

const read = Effect.fnUntraced(function* (id: string, dayStart: TimeOfDay) {
	const values = yield* (yield* AccountPreferenceRows).findById(id).pipe(
		Effect.map(({ locale, timezone, units }): Values => ({ locale, timezone, units })),
		Effect.catchTag("NoSuchElementError", () => Effect.succeed(DEFAULTS)),
	);
	// A change writes the past zone first and this reads it last, so no reader sees the new zone without the old one.
	const past = yield* (yield* PastZoneRows).findMany({ orderBy: { direction: "asc", field: "until" }, where: { account: id } });
	const preferences: Values & AccountZones = { ...values, dayStart, pastZones: past.map(({ until, zone }) => ({ until, zone })) };
	return preferences;
});

export function get(dayStart: TimeOfDay) {
	return Effect.fn("AccountPreferencesStore.get")((id: string) => read(id, dayStart).pipe(Effect.catch(providerFailure)));
}
