import { Schema } from "effect";
import { expect, it } from "vitest";
import { addDays, countDays, Day, Days, daysBetween, formatDay, formatDays, weekdayOf } from "#day.ts";

it("counts over the ends of months and years, leap days and clock changes", () => {
	expect(addDays(Day.make("2028-02-28"), 1)).toBe("2028-02-29");
	expect(addDays(Day.make("2026-12-31"), 1)).toBe("2027-01-01");
	expect(daysBetween(Day.make("2026-03-28"), Day.make("2026-03-30"))).toBe(2);
	expect(daysBetween(Day.make("2026-12-31"), Day.make("2026-12-01"))).toBe(-30);
});

it("names the weekday from Monday, 1, to Sunday, 7, and writes the date in words", () => {
	expect([28, 29, 30, 31].map((date) => weekdayOf(Day.make(`2026-12-${date}`)))).toStrictEqual([1, 2, 3, 4]);
	expect(weekdayOf(Day.make("2027-01-03"))).toBe(7);
	expect(formatDay(Day.make("2026-12-31"), { locale: "en-GB", weekday: "long" })).toBe("Thursday");
});

it("takes only a date that exists, written as an ISO date", () => {
	expect(["2026-02-28", "2026-02-31", "2026-3-01", "2026-12-31T10:00:00Z", "0026-12-31"].filter(Schema.is(Day))).toStrictEqual(["2026-02-28"]);
});

it("counts and writes a span with its first and its last day, and refuses one that ends before it begins", () => {
	const span = Days.make({ from: Day.make("2026-12-30"), to: Day.make("2027-01-02") });
	expect(countDays(span)).toBe(4);
	expect(countDays(Days.make({ from: span.from, to: span.from }))).toBe(1);
	expect(formatDays(span, { dateStyle: "long", locale: "en-GB" })).toMatch(/^30 December 2026.+2 January 2027$/u);
	expect(Schema.is(Days)({ from: span.to, to: span.from })).toBe(false);
});
