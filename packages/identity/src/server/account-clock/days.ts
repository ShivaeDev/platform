import { Array as Arr, DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { accountDays } from "#accountDays.ts";
import { DayWindowLimit } from "#server/account-clock/DayWindowLimit.ts";
import { decodeDay } from "#server/account-clock/dayRange.ts";
import { MAX_WINDOW_DAYS } from "#server/account-clock/settings.ts";
import { AccountPreferencesStore } from "#server/account-preferences/service.ts";

export interface LogicalDayBounds {
	readonly day: string;
	readonly end: DateTime.Utc;
	readonly start: DateTime.Utc;
}

// SQL receives each day's bounds as data instead of re-deriving them, so a DST gap or a tzdata difference between PostgreSQL and Effect cannot move a row into another day.
function table(bounds: readonly LogicalDayBounds[]) {
	return (alias: string) =>
		Effect.map(
			SqlClient.SqlClient,
			(sql) =>
				sql`(values ${sql.csv(bounds.map(({ day, end, start }) => sql`(${day}::date, ${DateTime.formatIso(start)}::timestamptz, ${DateTime.formatIso(end)}::timestamptz)`))}) as ${sql(alias)}(day, starts_at, ends_at)`,
		);
}

export function days(minutes: number) {
	return Effect.fn("AccountClock.days")(function* (account: string, range: { readonly from: string; readonly to: string }) {
		const first = yield* decodeDay(range.from);
		const last = yield* decodeDay(range.to);
		const count = (DateTime.toEpochMillis(last) - DateTime.toEpochMillis(first)) / 86_400_000 + 1;
		if (count < 1 || count > MAX_WINDOW_DAYS) {
			return yield* new DayWindowLimit({ from: range.from, limit: MAX_WINDOW_DAYS, to: range.to });
		}
		const { boundsOfDay } = accountDays(yield* (yield* AccountPreferencesStore).get(account), minutes);
		const bounds = Arr.makeBy(count, (index) => {
			const day = DateTime.formatIsoDateUtc(DateTime.add(first, { days: index }));
			return { day, ...boundsOfDay(day) };
		});
		return { days: bounds, end: Arr.lastNonEmpty(bounds).end, start: Arr.headNonEmpty(bounds).start, table: table(bounds) };
	});
}
