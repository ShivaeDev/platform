import { DateTime, Option, Schema } from "effect";

// A date on a person's calendar, such as 2026-12-31. It is text that sorts by time, and it needs no time zone.
// The brand keeps out a date cut from toISOString, which is the day in UTC, and one with a bare 1 for January.
export const Day = Schema.String.check(
	Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u),
	Schema.makeFilter(
		(value) => {
			const parsed = DateTime.make(value);
			return Option.isSome(parsed) && DateTime.formatIsoDateUtc(parsed.value) === value;
		},
		{ expected: "an ISO calendar date" },
	),
).pipe(Schema.brand("@shivaedev/identity/Day"));
export type Day = typeof Day.Type;

function midnightOf(day: Day) {
	const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);
	return DateTime.setPartsUtc(DateTime.fromEpochSeconds(0), { day: date, month, year });
}

export function addDays(day: Day, days: number): Day {
	return Day.make(DateTime.formatIsoDateUtc(DateTime.add(midnightOf(day), { days })));
}

export function daysBetween(from: Day, to: Day) {
	return (DateTime.toEpochMillis(midnightOf(to)) - DateTime.toEpochMillis(midnightOf(from))) / 86_400_000;
}

// From Monday, 1, to Sunday, 7.
export const Weekday = Schema.Literals([1, 2, 3, 4, 5, 6, 7]);
export type Weekday = typeof Weekday.Type;

export function weekdayOf(day: Day): Weekday {
	return Weekday.literals[DateTime.getPartUtc(midnightOf(day), "weekDay") - 1] ?? 7;
}

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions & { readonly locale: string }) {
	return DateTime.formatUtc(midnightOf(day), options);
}
