import { Array as Arr, DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { accountDays } from "#accountDays.ts";
import { addDays, type Day, daysBetween } from "#day.ts";
import { DayWindowLimit } from "#server/account-clock/DayWindowLimit.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

const MAX_WINDOW_DAYS = 366;

export interface DayBounds {
	readonly day: Day;
	readonly end: DateTime.Utc;
	readonly start: DateTime.Utc;
}

// SQL receives each day's bounds as data instead of re-deriving them, so a DST gap or a tzdata difference between PostgreSQL and Effect cannot move a row into another day.
function table(bounds: readonly DayBounds[]) {
	return (alias: string) =>
		Effect.map(
			SqlClient.SqlClient,
			(sql) =>
				sql`(values ${sql.csv(bounds.map(({ day, end, start }) => sql`(${day}::date, ${DateTime.formatIso(start)}::timestamptz, ${DateTime.formatIso(end)}::timestamptz)`))}) as ${sql(alias)}(day, starts_at, ends_at)`,
		);
}

export const days = Effect.fn("AccountClock.days")(function* (account: string, { from, to }: { readonly from: Day; readonly to: Day }) {
	const count = daysBetween(from, to) + 1;
	if (count < 1 || count > MAX_WINDOW_DAYS) {
		return yield* new DayWindowLimit({ from, limit: MAX_WINDOW_DAYS, to });
	}
	const { boundsOfDay } = accountDays(yield* (yield* AccountPreferencesStore).get(account));
	const bounds = Arr.makeBy(count, (index) => {
		const day = addDays(from, index);
		return { day, ...boundsOfDay(day) };
	});
	return { days: bounds, end: Arr.lastNonEmpty(bounds).end, start: Arr.headNonEmpty(bounds).start, table: table(bounds) };
});
