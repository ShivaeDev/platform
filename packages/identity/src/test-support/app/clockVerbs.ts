import { DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { zoneOfMoment } from "#accountDays.ts";
import type { Callers } from "#test/app/callers.ts";
import type { Host } from "#test/app/host.ts";

interface Range {
	readonly from: string;
	readonly to: string;
}

const events = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table if not exists clock_events (id integer primary key, at timestamptz not null)`;
	return sql;
});

export function clockVerbs({ clock, preferences }: Host, { account }: Callers, tell: (line: string) => void) {
	function idOf(name: string) {
		return account(name).user.id;
	}
	function window(name: string, range: Range) {
		return clock.days(idOf(name), range);
	}
	return {
		// What the app writes beside an entry of each time.
		clockTimes: (name: string, instants: readonly string[]) =>
			Effect.map(preferences.get(idOf(name)), (zones) =>
				Object.fromEntries(
					instants.map((instant) => {
						const moment = DateTime.makeUnsafe(instant);
						return [instant, DateTime.formatIsoZoned(DateTime.setZoneNamedUnsafe(moment, zoneOfMoment(zones, moment))).slice(11, 16)];
					}),
				),
			),
		dailyCounts: Effect.fnUntraced(function* (name: string, range: Range) {
			tell(`a trend counts the events in each of ${name}'s days from ${range.from} to ${range.to}`);
			const sql = yield* events;
			const days = yield* (yield* window(name, range)).table("days");
			const rows = yield* sql<{ count: number; day: string }>`
				select days.day::text as day, count(clock_events.id)::int as count
				from ${days}
				left join clock_events on clock_events.at >= days.starts_at and clock_events.at < days.ends_at
				group by days.day order by days.day`;
			return rows.map(({ count, day }) => `${day}: ${count}`);
		}),
		dayRange: (name: string, day: string) =>
			Effect.map(clock.dayRange(idOf(name), day), ({ end, start }) => ({ end: DateTime.formatIso(end), start: DateTime.formatIso(start) })),
		// The day it is for each person, now or at the given time.
		daysOf: Effect.fnUntraced(function* (names: readonly string[], instant?: string) {
			const at = instant === undefined ? undefined : DateTime.makeUnsafe(instant);
			const days = yield* Effect.forEach(names, (name) => clock.logicalDay(idOf(name), at));
			return Object.fromEntries(names.map((name, index) => [name, days[index]]));
		}),
		daysOfEvents: Effect.fnUntraced(function* (name: string, range: Range) {
			const sql = yield* events;
			const days = yield* (yield* window(name, range)).table("days");
			const rows = yield* sql<{ at: string; day: string }>`
				select to_char(clock_events.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as at, days.day::text as day
				from clock_events join ${days} on clock_events.at >= days.starts_at and clock_events.at < days.ends_at
				order by clock_events.id`;
			return Object.fromEntries(rows.map(({ at, day }) => [at, day]));
		}),
		dayWindow: (name: string, range: Range) =>
			window(name, range).pipe(
				Effect.map(({ days, end, start }) => ({
					days: days.map((day) => `${day.day} ${DateTime.formatIso(day.start)} ${DateTime.formatIso(day.end)}`),
					end: DateTime.formatIso(end),
					start: DateTime.formatIso(start),
				})),
				Effect.catchTag("DayWindowLimit", ({ message }) => Effect.succeed(message)),
			),
		logicalDays: (name: string, instants: readonly string[]) =>
			Effect.map(
				Effect.forEach(instants, (instant) => clock.logicalDay(idOf(name), DateTime.makeUnsafe(instant))),
				(days) => Object.fromEntries(instants.map((instant, index) => [instant, days[index]])),
			),
		recordsEvents: Effect.fnUntraced(function* (instants: readonly string[]) {
			tell(`events are stored at ${instants.join(", ")}`);
			const sql = yield* events;
			yield* sql`insert into clock_events (id, at) values ${sql.csv(instants.map((at, id) => sql`(${id}, ${at}::timestamptz)`))}`;
		}),
	};
}
