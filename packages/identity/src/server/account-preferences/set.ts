import { DateTime, Effect, Option } from "effect";
import type { AccountPreferenceValues } from "#accountPreferenceValues.ts";
import { PastZoneRows } from "#server/account-preferences/PastZoneRows.ts";
import { AccountPreferenceRows } from "#server/account-preferences/Rows.ts";
import { providerFailure } from "#server/providerFailure.ts";

const store = Effect.fnUntraced(function* (id: string, values: typeof AccountPreferenceValues.Type) {
	const repository = yield* AccountPreferenceRows;
	const before = yield* repository.findOne({ where: { id } });
	if (Option.isSome(before) && before.value.timezone !== values.timezone) {
		// Written first: if the second write fails, a past zone beside the same current one changes no day.
		yield* (yield* PastZoneRows).insertOrIgnore({ account: id, until: yield* DateTime.now, zone: before.value.timezone });
	}
	yield* repository.upsert({ id, ...values }, { updateColumns: ["locale", "timezone", "units"] });
});

export const set = Effect.fn("AccountPreferencesStore.set")((id: string, values: typeof AccountPreferenceValues.Type) =>
	store(id, values).pipe(Effect.catch(providerFailure)),
);
