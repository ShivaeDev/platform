import { Effect, Option, Schema } from "effect";
import { accountPreferenceHeaders } from "#accountPreferenceHeaders.ts";
import { AccountPreferenceValues } from "#accountPreferenceValues.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

export type RememberVisitor = Effect.Success<typeof rememberVisitor>;

// Keeps the time zone and the language that the page sent, unless the person has some already.
export const rememberVisitor = Effect.gen(function* () {
	const store = yield* AccountPreferencesStore;
	return Effect.fn("Identity.rememberVisitor")(function* (userId: string, headers: Headers | undefined) {
		const values = Schema.decodeUnknownOption(AccountPreferenceValues)({
			locale: headers?.get(accountPreferenceHeaders.locale),
			timezone: headers?.get(accountPreferenceHeaders.timezone),
			units: "metric",
		});
		if (Option.isSome(values)) {
			yield* store.capture(userId, values.value);
		}
	});
});
