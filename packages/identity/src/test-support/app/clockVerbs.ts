import { DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { zoneOfMoment } from "#accountDays.ts";
import type { AccountPreferenceValues } from "#accountPreferenceValues.ts";
import { Day } from "#day.ts";
import type { Caller, Callers } from "#test/app/callers.ts";

interface Range {
	readonly from: string;
	readonly to: string;
}

function daysIn({ from, to }: Range) {
	return { from: Day.make(from), to: Day.make(to) };
}

const events = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table if not exists clock_events (id integer primary key, at timestamptz not null)`;
	return sql;
});

export function clockVerbs({ answerTo, host: { clock, preferences }, idOf, rpc }: Callers) {
	function daysTable(name: string, range: Range) {
		return Effect.flatMap(clock.days(idOf(name), daysIn(range)), (days) => days.table("days"));
	}
	return {
		boundsOfDay: (name: string, day: string) =>
			Effect.map(clock.boundsOfDay(idOf(name), Day.make(day)), ({ end, start }) => ({
				end: DateTime.formatIso(end),
				start: DateTime.formatIso(start),
			})),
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
		// A trend that counts the stored events in each of the person's days.
		dailyCounts: Effect.fnUntraced(function* (name: string, range: Range) {
			const sql = yield* events;
			const days = yield* daysTable(name, range);
			const rows = yield* sql<{ count: number; day: string }>`
				select days.day::text as day, count(clock_events.id)::int as count
				from ${days}
				left join clock_events on clock_events.at >= days.starts_at and clock_events.at < days.ends_at
				group by days.day order by days.day`;
			return rows.map(({ count, day }) => `${day}: ${count}`);
		}),
		daysOf: (names: readonly string[], instant?: string) => {
			function dayOf(id: string) {
				return instant === undefined ? clock.today(id) : clock.dayOfMoment(id, DateTime.makeUnsafe(instant));
			}
			return Effect.all(Object.fromEntries(names.map((name) => [name, dayOf(idOf(name))])));
		},
		daysOfEvents: Effect.fnUntraced(function* (name: string, range: Range) {
			const sql = yield* events;
			const days = yield* daysTable(name, range);
			const rows = yield* sql<{ at: string; day: string }>`
				select to_char(clock_events.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as at, days.day::text as day
				from clock_events join ${days} on clock_events.at >= days.starts_at and clock_events.at < days.ends_at
				order by clock_events.id`;
			return Object.fromEntries(rows.map(({ at, day }) => [at, day]));
		}),
		daysOfMoments: (name: string, instants: readonly string[]) =>
			Effect.all(Object.fromEntries(instants.map((instant) => [instant, clock.dayOfMoment(idOf(name), DateTime.makeUnsafe(instant))]))),
		dayWindow: (name: string, range: Range) =>
			clock.days(idOf(name), daysIn(range)).pipe(
				Effect.map(({ days, end, start }) => ({
					days: days.map((day) => `${day.day} ${DateTime.formatIso(day.start)} ${DateTime.formatIso(day.end)}`),
					end: DateTime.formatIso(end),
					start: DateTime.formatIso(start),
				})),
				Effect.catchTag("DayWindowLimit", ({ message }) => Effect.succeed(message)),
			),
		movesTo: (name: string, timezone: string) =>
			rpc({ cookie: name }, (ask) => ask("identity.accountPreferences.set", { locale: "en-US", timezone, units: "imperial" })),
		preferencesOf: (caller: Caller) => answerTo(caller, (ask) => ask("identity.accountPreferences.get", undefined)),
		savesPreferences: (caller: Caller, values: typeof AccountPreferenceValues.Type) =>
			answerTo(caller, (ask) => Effect.as(ask("identity.accountPreferences.set", values), "saved")),
		storesEventsAt: Effect.fnUntraced(function* (instants: readonly string[]) {
			const sql = yield* events;
			yield* sql`insert into clock_events (id, at) values ${sql.csv(instants.map((at, id) => sql`(${id}, ${at}::timestamptz)`))}`;
		}),
	};
}
