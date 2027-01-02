import { DateTime, Effect, Schema } from "effect";
import type { Html } from "effect/ui/html";
import { Day, Days, type TakenDays } from "@shivaedev/identity/day.ts";
import { Loan } from "#test/apps/days.ts";
import { form } from "#ui/form.ts";

declare const today: Day;
declare const loading: Day | undefined;
declare const unanswered: TakenDays | undefined;
declare const taken: readonly Days[];
declare const maybeTaken: readonly Days[] | undefined;
declare const rows: readonly { readonly days: Days; readonly id: number }[];
function saves<F extends Schema.Struct.Fields>(fields: F) {
	return { name: "save", payload: Schema.Struct(fields), run: (_input: Schema.Struct.Type<F>) => Effect.void };
}

form(saves(Loan.fields), (loan) => [
	// @ts-expect-error A calendar knows which day it is for the person.
	loan.days("When"),
	loan.days("When", { today }),
	// @ts-expect-error The query has not answered yet.
	loan.days("When", unanswered),
	// @ts-expect-error The query has not answered yet, and every day would look free.
	loan.days("When", { taken: maybeTaken, today }),
	// @ts-expect-error Text that nobody checked is no day.
	loan.days("When", { taken, today: "2027-01-11" }),
	// @ts-expect-error A day from a clock is a moment, and its date depends on the zone.
	loan.days("When", { taken, today: DateTime.nowUnsafe() }),
	// @ts-expect-error The query has not answered yet.
	loan.days("When", { taken, today: loading }),
	// @ts-expect-error The rows hold the days.
	loan.days("When", { taken: rows, today }),
	// @ts-expect-error Two days may stand in the wrong order, so `Days.make` checks them.
	loan.days("When", { taken: [{ from: today, to: today }], today }),
	// @ts-expect-error A wrong name would leave the calendar without its end.
	loan.days("When", { max: today, taken, today }),
	// @ts-expect-error Nobody types into a calendar.
	loan.days("When", { placeholder: "From", taken, today }),
	// @ts-expect-error A span is one answer and no group of two dates.
	loan.days.from("First day"),
	loan.days("When", { taken: rows.map(({ days }) => days), today }),
]);
// @ts-expect-error The first press would be saved as one day before somebody has pressed the last.
form(saves(Loan.fields), (loan, { autosave }) => [loan.days("When", { today }), autosave()]);
form(saves({ day: Day }), (booking, { autosave }) => [booking.day("Day"), autosave()]);
form(saves({ day: Day }), (booking, { save }) => [
	save(),
	// @ts-expect-error The phone's own picker would offer the days that are taken.
	booking.day("Which evening?", { taken }),
	// @ts-expect-error Without the days that are taken it is the phone's own picker, which needs no today.
	booking.day("Which evening?", { today }),
	// @ts-expect-error The phone's own picker has no last day.
	booking.day("Which evening?", { last: today }),
	// @ts-expect-error Nobody types into a calendar.
	booking.day("Which evening?", { enter: "saves", taken, today }),
	// @ts-expect-error The query has not answered yet, and the phone's own picker would offer the days that are taken.
	booking.day("Which evening?", unanswered),
	// @ts-expect-error The hint stands beside the days, and a third argument would be lost.
	booking.day("Which evening?", { taken, today }, { hint: "From 18:00" }),
	booking.day("Which evening?", { taken, today }),
	booking.day("Which evening?", { enter: "saves" }),
	booking.day("Which evening?", [[today, "Today"]]),
]);
form(saves({ from: Day, to: Day }), (loan, { save }) => [
	save(),
	// @ts-expect-error Two days of one span are one field.
	loan.from("From"),
]);
// An employment that may have no last day yet is no span.
form(saves({ from: Day, to: Schema.NullOr(Day) }), (job, { save }) => [save(), job.from("From"), job.to("Until")]);
form(saves({ days: Schema.Union([Days, Schema.Literal("always")]), pauses: Schema.Array(Days) }), (shop, { save }) => [
	save(),
	// @ts-expect-error A span or a word has no control of its own.
	shop.days("When", { taken, today }),
	// @ts-expect-error Neither have many spans.
	shop.pauses("Closed", { taken, today }),
]);
const Short = Days.check(Schema.makeFilter(({ from, to }) => from === to)).annotate({ title: "One day" });
form(saves({ maybe: Schema.NullOr(Days), short: Short, sometimes: Schema.optionalKey(Days) }), (plan, { save }) => [
	save(),
	plan.maybe("When", { taken: [], today }),
	plan.short("When", { taken: [], today }),
	plan.sometimes("When", { taken: [], today }),
]);

declare const h: Html.H<never>;
declare const others: TakenDays;
const Reserve = form(saves(Loan.fields), (loan, { save }, page: { readonly others: TakenDays }) => [loan.days("When", page.others), save("Reserve")]);
// @ts-expect-error The page says which days are taken where the form asks for it.
Reserve(h, { toolId: 1 });
// @ts-expect-error Two days may stand in the wrong order, so `Days.make` checks them.
Reserve(h, { days: { from: today, to: today }, others, toolId: 1 });
Reserve(h, { days: Days.make({ from: today, to: today }), others, toolId: 1 });
