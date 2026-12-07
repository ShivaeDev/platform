import { Array as Arr, DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { DayWindowLimit } from "#server/account-clock/DayWindowLimit.ts";
import { dayBounds } from "#server/account-clock/dayBounds.ts";
import { decodeDay } from "#server/account-clock/dayRange.ts";
import { MAX_WINDOW_DAYS } from "#server/account-clock/settings.ts";
import { zone } from "#server/account-clock/zone.ts";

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
		const timeZone = yield* zone(account);
		const bounds = yield* Effect.forEach(
			Arr.makeBy(count, (index) => DateTime.add(first, { days: index })),
			(day) => Effect.map(dayBounds(day, timeZone, minutes), ({ end, start }) => ({ day: DateTime.formatIsoDateUtc(day), end, start })),
		);
		const window = yield* Effect.all({ first: dayBounds(first, timeZone, minutes), last: dayBounds(last, timeZone, minutes) });
		return { days: bounds, end: window.last.end, start: window.first.start, table: table(bounds) };
	});
}
