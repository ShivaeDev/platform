import { Schema } from "effect";
import { expect } from "vitest";
import { Day, Days } from "@shivaedev/identity/day.ts";
import { days, Loan, plainly, TODAY } from "#test/apps/days.ts";
import { forms, refuses, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const TUE = "Tuesday, January 12, 2027";
const THU = "Thursday, January 14, 2027";
const SAT = "Saturday, January 16, 2027";

const reserves = shows((server) => {
	const Reserve = form(server.saves(Loan), (loan, { save }) => [loan.days("When", { today: TODAY }), save("Reserve")]);
	return (h) => Reserve(h, { toolId: 1 });
});

const Maybe = Schema.Struct({ id: Schema.Number, when: Schema.NullOr(Days) });
const maybe = shows((server) => {
	const Form = form(server.saves(Maybe), (row, { save }) => [row.when("When", { today: TODAY }), save("Save")]);
	return (h) => Form(h, { id: 1, when: null });
});
forms.it("after she has taken her first day back the next press is a first day again", [maybe], function* ({ got, presses }) {
	yield* presses(TUE);
	yield* presses("No day");
	yield* presses(THU);
	yield* presses("Save");
	yield* presses("No day");
	yield* presses("Save");
	expect(got()).toStrictEqual([
		{ id: 1, when: days("14") },
		{ id: 1, when: null },
	]);
});

const Block = Schema.Struct({
	length: Schema.Union([
		Schema.Struct({ kind: Schema.Literal("whole"), when: Days }),
		Schema.Struct({ kind: Schema.Literal("hours"), when: Day }),
		Schema.Struct({ kind: Schema.Literal("evening"), when: Day }),
	]),
});
const blocks = shows((server) => {
	const Form = form(server.saves(Block), (block, { save }) => [
		block.length("Length", {
			evening: ["Evening", ({ when }) => when("Date", { taken: [], today: TODAY })],
			hours: ["Hours", ({ when }) => when("Date")],
			whole: ["Whole days", ({ when }) => when("Days", { today: TODAY })],
		}),
		save("Block"),
	]);
	return (h) => Form(h, {});
});
forms.it("a span in one case and a day in another share a name and nothing else", [blocks], function* ({ got, picks, presses, types, value }) {
	yield* picks("Hours");
	yield* types("Date", "2027-01-20");
	yield* picks("Whole days");
	yield* presses(TUE);
	yield* presses(THU);
	yield* picks("Evening");
	yield* picks("Hours");
	expect(value({ label: "Date" })).toBe("");
	yield* picks("Whole days");
	yield* presses("Block");
	expect(got()).toStrictEqual([{ length: { kind: "whole", when: days("12", "14") } }]);
});

const Trip = Schema.Struct({ away: Schema.Boolean, days: Schema.optionalKey(Days), id: Schema.Number });
const trip = shows((server) => {
	const Form = form(server.saves(Trip), (row, { save }) => [
		row.away("Away"),
		row.away.value === true && row.days("Days", { today: TODAY }),
		save("Save"),
	]);
	return (h) => Form(h, { away: false, id: 1 });
});
forms.it("days that she picked in a field that has left the screen are not sent", [trip], function* ({ got, picks, presses }) {
	yield* picks("Away");
	yield* presses(TUE);
	yield* picks("Away");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ away: false, id: 1 }]);
});

const Booking = Schema.Struct({ days: Days, id: Schema.Number });
const changes = shows((server) => {
	const Form = form(server.saves(Booking), (row, { save }) => [row.days("Days", { today: TODAY }), save("Save")]);
	return (h, turn) => Form(h, { days: turn === 0 ? days("12", "13") : days("2027-03-02", "2027-03-04"), id: 1 });
});
forms.it("when somebody else moves a booking while she does, she reads which days are theirs", [changes], function* ({ presses, text, turns }) {
	yield* presses(THU);
	yield* turns();
	expect(plainly(text())).toContain("Mar 2 – 4, 2027");
});
forms.it("a booking that somebody else has moved shows in its new month", [changes], function* ({ text, turns }) {
	yield* turns();
	expect(plainly(text())).toContain("March 2027");
});

forms.it("days that she picked are there after a reload, in their month", [reserves], function* ({ got, presses, reloads, text }) {
	yield* presses("Next month");
	yield* presses("Tuesday, February 9, 2027");
	yield* presses("Thursday, February 11, 2027");
	yield* reloads();
	expect(text()).toContain("February 2027");
	yield* presses("Reserve");
	expect(got()).toStrictEqual([{ days: days("2027-02-09", "2027-02-11"), toolId: 1 }]);
});

const Short = Schema.Struct({
	days: Days.check(Schema.makeFilter(({ from, to }) => Number(to.slice(8)) - Number(from.slice(8)) < 3, { message: "At most 3 days" })),
});
const atMostThree = shows((server) => {
	const Form = form(server.saves(Short), (row, { save }) => [row.days("Days", { today: TODAY }), save("Save")]);
	return (h) => Form(h, {});
});
forms.it(
	"a span that the command refuses says why at the field, and the next pick repairs it",
	[atMostThree],
	function* ({ focused, got, group, presses }) {
		yield* presses(TUE);
		yield* presses(SAT);
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		expect(group("Days")).toContain("At most 3 days");
		expect(focused()).toBe("Saturday, January 16, 2027: Last day");
		yield* presses(THU);
		yield* presses(SAT);
		yield* presses("Save");
		expect(got()).toStrictEqual([{ days: days("14", "16") }]);
	},
);

forms.it(
	"what the server says against the days stands at the calendar until she picks others",
	[refuses("days", "Just taken"), reserves],
	function* ({ group, presses }) {
		yield* presses(TUE);
		yield* presses("Reserve");
		expect(group("When")).toContain("Just taken");
		yield* presses(THU);
		expect(group("When")).not.toContain("Just taken");
	},
);

forms.it("a span that the command refuses is still there after a reload", [atMostThree], function* ({ presses, reloads, text }) {
	yield* presses(TUE);
	yield* presses(SAT);
	yield* reloads();
	expect(plainly(text())).toContain("Jan 12 – 16, 2027");
});

const Twice = Schema.Struct({ day: Day, note: Schema.NullOr(Schema.String) });
forms.it(
	"one day is the same in the calendar and in the phone's picker, and a pick fills another field",
	[
		shows((server) => {
			const Form = form(server.saves(Twice), (row, { save }) => [
				row.day("Typed"),
				row.day("Picked", { sets: (day) => ({ note: `on ${day}` }), taken: [], today: TODAY }),
				row.note("Note"),
				save("Save"),
			]);
			return (h) => Form(h, {});
		}),
	],
	function* ({ got, presses, types, value }) {
		yield* presses(TUE);
		expect(value({ label: "Typed" })).toBe("2027-01-12");
		yield* types("Typed", "2027-02-14");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ day: "2027-02-14", note: "on 2027-01-12" }]);
	},
);

const Visit = Schema.Struct({ id: Schema.Number, note: Schema.NullOr(Schema.String), when: Schema.optionalKey(Days) });
const fillsTheNote = shows((server) => {
	const Form = form(server.saves(Visit), (visit, { save }) => [
		visit.when("When", { sets: (when) => ({ note: when === undefined ? "No visit" : `From ${when.from}` }), today: TODAY }),
		visit.note("Note"),
		save("Save"),
	]);
	return (h) => Form(h, { id: 1, note: null, when: days("12") });
});

forms.it("taking away days that may be missing fills the note beside them", [fillsTheNote], function* ({ got, presses }) {
	yield* presses("No day");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ id: 1, note: "No visit" }]);
});
