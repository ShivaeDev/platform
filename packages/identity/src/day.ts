import { DateTime, Option, Schema } from "effect";

// A date on a person's calendar, such as 2026-12-31. It is text that sorts by time, and it needs no time zone.
// The brand keeps out text that nobody checked, above all a date cut from toISOString, which is the day in UTC.
// A date field makes 0026 out of a year typed as 26, so a year starts with no zero.
export const Day = Schema.String.check(
	Schema.isPattern(/^[1-9]\d{3}-\d{2}-\d{2}$/u, { expected: "a date such as 2026-12-31" }),
	Schema.makeFilter(
		(value) => {
			const parsed = DateTime.make(value);
			return Option.isSome(parsed) && DateTime.formatIsoDateUtc(parsed.value) === value;
		},
		{ expected: "a date that the calendar has" },
	),
)
	.annotate({ format: "date" })
	.pipe(Schema.brand("@shivaedev/identity/Day"));
export type Day = typeof Day.Type;

function midnightOf(day: Day) {
	return Option.getOrThrow(DateTime.make(day));
}

export function addDays(day: Day, days: number): Day {
	return Day.make(DateTime.formatIsoDateUtc(DateTime.add(midnightOf(day), { days })));
}

export function daysBetween(from: Day, to: Day) {
	return (DateTime.toEpochMillis(midnightOf(to)) - DateTime.toEpochMillis(midnightOf(from))) / 86_400_000;
}

// From Monday, 1, to Sunday, 7. DateTime counts Sunday as 0.
export const Weekday = Schema.Literals([1, 2, 3, 4, 5, 6, 7]);
export type Weekday = typeof Weekday.Type;

export function weekdayOf(day: Day): Weekday {
	return Weekday.literals[DateTime.getPartUtc(midnightOf(day), "weekDay") - 1] ?? 7;
}

export function mondayOf(day: Day): Day {
	return addDays(day, 1 - weekdayOf(day));
}

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions & { readonly locale: string }) {
	return DateTime.formatUtc(midnightOf(day), options);
}
