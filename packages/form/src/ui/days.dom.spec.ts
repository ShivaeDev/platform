import { Schema } from "effect";
import { expect } from "vitest";
import { addDays, Days, type TakenDays } from "@shivaedev/identity/day.ts";
import { days, Loan, plainly, TODAY } from "#test/apps/days.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Plan = Schema.Struct({ days: Schema.NullOr(Days), toolId: Schema.Number });
const Change = Schema.Struct({ days: Days, id: Schema.Number });
const others: TakenDays = { taken: [days("18", "20")], today: TODAY };

const reserves = shows((server) => {
	const Reserve = form(server.saves(Loan), (loan, { save }, page: { readonly taken: TakenDays }) => [loan.days("When", page.taken), save("Reserve")]);
	return (h, turn) => Reserve(h, { says: "Reserved", taken: { ...others, today: addDays(TODAY, turn) }, toolId: 1 });
});

forms.it("she reserves a tool from one day to another, and then another day of its own", [reserves], function* ({ got, presses }) {
	yield* presses("Reserve");
	expect(got()).toStrictEqual([]);
	yield* presses("Tuesday, January 12, 2027");
	yield* presses("Thursday, January 14, 2027");
	yield* presses("Reserve");
	yield* presses("Friday, January 15, 2027");
	yield* presses("Reserve");
	yield* presses("Saturday, January 16, 2027");
	yield* presses("Reserve");
	expect(got()).toStrictEqual([days("12", "14"), days("15"), days("16")].map((each) => ({ days: each, toolId: 1 })));
});

forms.it("the day that she picked is over while the page is open", [reserves], function* ({ presses, said, turns }) {
	yield* presses("Monday, January 11, 2027");
	yield* turns();
	expect(said()).toBe("Jan 11, 2027. Jan 11, 2027 is over. Pick other days.");
	yield* presses("Wednesday, January 13, 2027");
	expect(said()).toBe("Jan 13, 2027. Pick the last day, or leave it at one.");
});

const plans = shows((server) => {
	const Ask = form(server.saves(Plan), (loan, { save }) => [loan.days("When", others), save("Save")]);
	return (h) => Ask(h, { toolId: 1 });
});

forms.it("days that may stay open are picked in two presses, and the focus stays in the calendar", [plans], function* ({ focused, got, presses }) {
	yield* presses("Tuesday, January 12, 2027");
	expect(focused()).toBe("Tuesday, January 12, 2027: Picked");
	yield* presses("Thursday, January 14, 2027");
	yield* presses("Save");
	yield* presses("Friday, January 15, 2027");
	yield* presses("No day");
	yield* presses("Save");
	expect(got()).toStrictEqual([
		{ days: days("12", "14"), toolId: 1 },
		{ days: null, toolId: 1 },
	]);
});

const keepsTheDrill = shows((server) => {
	const Keep = form(server.saves(Change), (loan, { save }, page: { readonly taken: TakenDays }) => [loan.days("When", page.taken), save("Save")]);
	const own = days("09", "13");
	return (h) => Keep(h, { days: own, id: 7, taken: { taken: [own, ...others.taken], today: TODAY } });
});

forms.it(
	"she keeps the drill, which she already has, for another day, and not into somebody else's",
	[keepsTheDrill],
	function* ({ got, presses, said }) {
		expect(plainly(said())).toBe("Jan 9 – 13, 2027. It has begun, so you pick the last day.");
		yield* presses("Thursday, January 21, 2027");
		expect(plainly(said())).toBe("Jan 18, 2027 is taken, so it stays Jan 9 – 13, 2027.");
		yield* presses("Friday, January 15, 2027");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ days: days("09", "15"), id: 7 }]);
	},
);

const keepsTheDrillOverNewYear = shows((server) => {
	const Keep = form(server.saves(Change), (loan, { save }) => [loan.days("When", others), save("Save")]);
	return (h) => Keep(h, { days: days("2026-12-28", "2027-01-13"), id: 7 });
});

forms.it("a booking that began last month opens where its last day can still move", [keepsTheDrillOverNewYear], function* ({ got, presses }) {
	yield* presses("Friday, January 15, 2027");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ days: days("2026-12-28", "2027-01-15"), id: 7 }]);
});

forms.it("the month stays under her finger when she presses a day of the next one", [reserves], function* ({ got, presses, text }) {
	yield* presses("Friday, February 5, 2027");
	expect(text()).toContain("January 2027");
	yield* presses("Saturday, February 6, 2027");
	expect(text()).toContain("January 2027");
	yield* presses("Reserve");
	expect(got()).toStrictEqual([{ days: days("2027-02-05", "2027-02-06"), toolId: 1 }]);
});
