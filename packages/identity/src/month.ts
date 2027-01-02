import { DateTime, Option, Schema } from "effect";
import { Day, Days } from "#day.ts";

// A month of the calendar, such as 2026-12. It is text that sorts by time, and it needs no time zone.
export const Month = Schema.String.check(
	Schema.isPattern(/^[1-9]\d{3}-(?:0[1-9]|1[0-2])$/u, { expected: "a month such as 2026-12", message: "Write the month as 2026-12" }),
)
	.annotate({ format: "month" })
	.pipe(Schema.brand("@shivaedev/identity/Month"));
export type Month = typeof Month.Type;

function startOf(month: Month) {
	return Option.getOrThrow(DateTime.make(`${month}-01`));
}

export function monthOf(day: Day): Month {
	return Month.make(day.slice(0, 7));
}

export function addMonths(month: Month, months: number): Month {
	return Month.make(DateTime.formatIsoDateUtc(DateTime.add(startOf(month), { months })).slice(0, 7));
}

export function daysOfMonth(month: Month): Days {
	const last = DateTime.endOf(startOf(month), "month");
	return Days.make({ from: Day.make(`${month}-01`), to: Day.make(DateTime.formatIsoDateUtc(last)) });
}

interface MonthWords extends Omit<Intl.DateTimeFormatOptions, "dateStyle" | "timeStyle"> {
	readonly locale?: string;
}

// "December 2026", or only the parts that are asked for, as Intl does it: { month: "long" } is "December". A month is one of this calendar
// also for a reader whose language counts by another.
export function formatMonth(month: Month, options: MonthWords = {}) {
	const parts: MonthWords = options.month === undefined && options.year === undefined ? { month: "long", year: "numeric", ...options } : options;
	return DateTime.formatUtc(startOf(month), { calendar: "gregory", ...parts });
}
