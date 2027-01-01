import { DateTime, Option, Schema } from "effect";

// A date on a person's calendar, such as 2026-12-31. It is text that sorts by time, and it needs no time zone.
// The brand keeps out text that nobody checked, above all a date cut from toISOString, which is the day in UTC.
// A date field makes 0026 out of a year typed as 26, so a year starts with no zero.
export const Day = Schema.String.check(
	Schema.isPattern(/^[1-9]\d{3}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/u, { expected: "a date such as 2026-12-31" }),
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

export const Days = Schema.Struct({ from: Day, to: Day })
	.annotate({
		description: "From one day to another, both included: `to` is the last day, and for one day it is the same as `from`",
	})
	.check(
		Schema.makeFilter(({ from, to }) => from <= to, {
			expected: "a last day that is not before the first",
			representation: { id: "@shivaedev/identity/isDays", payload: null },
		}),
	)
	.pipe(Schema.brand("@shivaedev/identity/Days"));
export type Days = typeof Days.Type;

export function countDays({ from, to }: Days) {
	return daysBetween(from, to) + 1;
}

export function formatDays({ from, to }: Days, { locale, ...options }: Intl.DateTimeFormatOptions & { readonly locale: string }) {
	return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).formatRange(Date.parse(from), Date.parse(to));
}

export const TakenDays = Schema.Struct({ taken: Schema.Array(Schema.Union([Day, Days])), today: Day }).annotate({
	description: "The days that somebody has, and which day it is for the person who asks",
});
export type TakenDays = typeof TakenDays.Type;
