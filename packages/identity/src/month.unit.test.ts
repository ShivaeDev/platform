import { Arbitrary, Effect, Schema } from "effect";
import { expect, it } from "vitest";
import { addDays, Day } from "#day.ts";
import { addMonths, daysOfMonth, formatMonth, Month, monthOf } from "#month.ts";

const Steps = Schema.Int.check(Schema.isBetween({ maximum: 2000, minimum: -2000 }));
const Near = Month.check(Schema.isPattern(/^[2-6]\d{3}/u));
const NearDay = Day.check(Schema.isPattern(/^[2-6]\d{3}/u));

function holds<A, I>(given: Schema.Codec<A, I>, law: (given: A) => boolean) {
	const checked = Effect.runSync(Arbitrary.checkEffect(Arbitrary.schema(given), law, { runs: 2000 }));
	expect(Arbitrary.formatCheckFailure(checked)).toBeUndefined();
}

it("steps of months add up, come back and keep the order of time", () =>
	holds(
		Schema.Struct({ month: Near, one: Steps, other: Steps }),
		({ month, one, other }) =>
			addMonths(addMonths(month, one), other) === addMonths(month, one + other)
			&& addMonths(month, 0) === month
			&& addMonths(month, one) < addMonths(month, other) === one < other,
	));

it("each day lies in the days of its month and of no other", () =>
	holds(NearDay, (day) => {
		const { from, to } = daysOfMonth(monthOf(day));
		return from <= day && day <= to && monthOf(from) === monthOf(to) && monthOf(addDays(to, 1)) === addMonths(monthOf(day), 1);
	}));

it("names a month in the reader's language", () => {
	expect(formatMonth(Month.make("2026-12"), { locale: "de" })).toBe("Dezember 2026");
	expect(formatMonth(Month.make("2026-12"), { locale: "en", month: "short" })).toBe("Dec");
});
