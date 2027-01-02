import { Schema } from "effect";
import { expect } from "vitest";
import { isUniqueBy } from "@shivaedev/contract/isUniqueBy.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Shifts = Schema.Struct({
	id: Schema.String,
	shifts: Schema.Array(Schema.Struct({ day: Schema.NonEmptyString, who: Schema.NullOr(Schema.String) })).check(
		isUniqueBy(({ who }) => who, { message: "This person has a shift" }),
	),
});
const shiftsPage = shows((server) => {
	const Form = form(server.saves(Shifts), (all, { save }) => [
		all.shifts("Shifts", "Shift", (shift) => [
			shift.who("Who", [
				[null, "Nobody yet"],
				["ada", "Ada"],
			]),
			shift.day("Day"),
		]),
		save("Save"),
	]);
	return (h) => Form(h, { id: "1", shifts: [{ day: "Monday", who: "ada" }] });
});
forms.it("once everybody has a shift, one that nobody has yet can still be added", [shiftsPage], function* ({ settle, text }) {
	yield* settle();
	expect(text()).toContain("Add shift");
});

const Team = Schema.Struct({
	helpers: Schema.Array(Schema.Struct({ team: Schema.Literals(["red", "blue"]), who: Schema.String })).check(isUniqueBy(({ who }) => who)),
	id: Schema.String,
});
const PEOPLE = { blue: [["bo", "Bo"]], red: [["ada", "Ada"]] } as const;
const teamPage = shows((server) => {
	const Form = form(server.saves(Team), (all, { save }) => [
		all.helpers("Helpers", "Helper", (one) => [one.team("Team", { blue: "Blue", red: "Red" }), one.who("Who", PEOPLE[one.team.value ?? "red"])]),
		save("Save"),
	]);
	return (h) => Form(h, { helpers: [{ team: "red", who: "ada" }], id: "1" });
});
forms.it("once everybody of the red team helps, somebody of the blue one may be added", [teamPage], function* ({ got, inRow, presses }) {
	yield* presses("Add helper");
	yield* inRow("Helper 2").picks("Blue");
	yield* inRow("Helper 2").picks("Bo");
	yield* presses("Save");
	expect(got()).toMatchObject([{ helpers: [{ who: "ada" }, { who: "bo" }] }]);
});
