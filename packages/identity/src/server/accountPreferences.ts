import { Effect, Layer } from "effect";
import { AccountPreferences } from "#AccountPreferences.ts";
import { AccountClock } from "#server/account-clock/service.ts";
import { AccountDayStart } from "#server/account-clock/settings.ts";
import { accountPreferencesStore } from "#server/account-preferences/store.ts";
import { accountPreferenceTables } from "#server/account-preferences/tables.ts";

interface AccountPreferencesOptions {
	// The minutes after midnight at which a person's day starts.
	readonly dayStart?: number;
}

export function accountPreferences({ dayStart = 0 }: AccountPreferencesOptions = {}) {
	return {
		migrations: { components: [accountPreferenceTables], loader: Effect.succeed([]) },
		module: AccountPreferences,
		// Ports, because the ports of other modules may ask which day it is, and one module's services cannot use another's.
		ports: AccountClock.layer.pipe(Layer.provide(Layer.succeed(AccountDayStart, dayStart)), Layer.provideMerge(accountPreferencesStore)),
	};
}
