import { Effect, Layer } from "effect";
import { AccountPreferences } from "#AccountPreferences.ts";
import { TimeOfDay } from "#accountDays.ts";
import { AccountClock } from "#server/account-clock/service.ts";
import { DayStart } from "#server/account-preferences/DayStart.ts";
import { accountPreferencesStore } from "#server/account-preferences/store.ts";
import { accountPreferenceTables } from "#server/account-preferences/tables.ts";

interface AccountPreferencesOptions {
	// When a person's day starts, such as 04:00 for an app in which it ends when they go to bed.
	readonly dayStart?: TimeOfDay;
}

export function accountPreferences({ dayStart = "00:00" }: AccountPreferencesOptions = {}) {
	return {
		migrations: { components: [accountPreferenceTables], loader: Effect.succeed([]) },
		module: AccountPreferences,
		// Ports, because the ports of other modules may ask which day it is, and one module's services cannot use another's.
		ports: AccountClock.layer.pipe(Layer.provideMerge(accountPreferencesStore), Layer.provide(Layer.succeed(DayStart, TimeOfDay.make(dayStart)))),
	};
}
