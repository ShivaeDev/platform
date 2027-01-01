import { Effect } from "effect";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";
import { todayIn } from "#server/todayIn.ts";

export const today = Effect.fn("AccountClock.today")(function* (account: string) {
	return yield* todayIn(yield* (yield* AccountPreferencesStore).get(account));
});
