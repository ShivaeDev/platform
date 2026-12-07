import { DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { AccountClock } from "#server/account-clock/service.ts";
import type { PreferencesHost } from "#test/account-preferences/host.ts";

interface Range {
	readonly from: string;
	readonly to: string;
}

const events = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table if not exists clock_events (id integer primary key, at timestamptz not null)`;
	return sql;
});

export function dayWindowVerbs(host: PreferencesHost, account: string, tell: (line: string) => void) {
	function window(range: Range) {
		return host.background(Effect.flatMap(AccountClock, (clock) => clock.days(account, range)));
	}
	return {
		clockDays: (instants: readonly string[]) =>
			Effect.forEach(instants, (instant) =>
				host.background(Effect.flatMap(AccountClock, (clock) => clock.logicalDay(account, DateTime.makeUnsafe(instant)))),
			).pipe(Effect.map((days) => Object.fromEntries(instants.map((instant, index) => [instant, days[index]])))),
		dailyCounts: (range: Range) =>
			Effect.gen(function* () {
				tell(`a trend query counts alice's events per logical day from ${range.from} to ${range.to}`);
				const sql = yield* events;
				const days = yield* (yield* window(range)).table("days");
				const rows = yield* sql<{ count: number; day: string }>`
					select days.day::text as day, count(clock_events.id)::int as count
					from ${days}
					left join clock_events on clock_events.at >= days.starts_at and clock_events.at < days.ends_at
					group by days.day order by days.day`;
				return rows.map(({ count, day }) => `${day}: ${count}`);
			}),
		recorded: (instants: readonly string[]) =>
			Effect.gen(function* () {
				tell(`alice's events are stored at ${instants.join(", ")}`);
				const sql = yield* events;
				yield* sql`insert into clock_events (id, at) values ${sql.csv(instants.map((at, id) => sql`(${id}, ${at}::timestamptz)`))}`;
			}),
		sqlDays: (range: Range) =>
			Effect.gen(function* () {
				const sql = yield* events;
				const days = yield* (yield* window(range)).table("days");
				const rows = yield* sql<{ at: string; day: string }>`
					select to_char(clock_events.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as at, days.day::text as day
					from clock_events join ${days} on clock_events.at >= days.starts_at and clock_events.at < days.ends_at
					order by clock_events.id`;
				return Object.fromEntries(rows.map(({ at, day }) => [at, day]));
			}),
		windowBounds: (range: Range) =>
			Effect.map(window(range), ({ days, end, start }) => ({
				days: days.map((day) => `${day.day} ${DateTime.formatIso(day.start)} ${DateTime.formatIso(day.end)}`),
				end: DateTime.formatIso(end),
				start: DateTime.formatIso(start),
			})),
		windowRefusal: (range: Range) => Effect.map(Effect.flip(window(range)), (error) => `${error._tag}: ${error.message}`),
	};
}
