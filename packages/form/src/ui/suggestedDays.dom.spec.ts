import { Schema } from "effect";
import { expect } from "vitest";
import { Day } from "@shivaedev/identity/day.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Expense = Schema.Struct({ householdId: Schema.String, on: Day, what: Schema.NonEmptyString });
const Entry = Schema.Struct({ day: Day, text: Schema.NonEmptyString });

// The clock of a story starts on this day.
const EVENING = Day.make("1970-01-01");
const MORNING = Day.make("1970-01-02");

const expenses = shows((server) => {
	const Form = form(server.saves(Expense), (expense, { save }) => [expense.what("What"), expense.on("Day"), save("Add")]);
	return (h, turn) => Form(h, { householdId: "h", on: turn === 0 ? EVENING : MORNING });
});

forms.it(
	"an expense that she began in the evening is there in the morning with its day, also where the page still shows the evening first, and once added it does not come back",
	[expenses],
	function* ({ got, presses, reloads, text, timePasses, turns, types, value }) {
		yield* types("What", "Bread");
		yield* timePasses("1 day");
		yield* reloads();
		yield* turns();
		expect([value({ label: "What" }), value({ label: "Day" })]).toStrictEqual(["Bread", EVENING]);
		expect(text()).toContain("This is your text from before.");
		expect(text()).not.toContain("Somebody changed");

		yield* presses("Add");
		expect(got()).toStrictEqual([{ householdId: "h", on: EVENING, what: "Bread" }]);

		yield* reloads();
		expect(value({ label: "What" })).toBe("");
		yield* turns();
		expect([value({ label: "What" }), value({ label: "Day" })]).toStrictEqual(["", MORNING]);
	},
);

forms.it(
	"an expense that is open over midnight stays as it is, and starting over takes the new day",
	[expenses],
	function* ({ presses, timePasses, turns, types, value }) {
		yield* types("What", "Bread");
		yield* timePasses("1 day");
		yield* turns();
		expect([value({ label: "What" }), value({ label: "Day" })]).toStrictEqual(["Bread", EVENING]);

		yield* presses("Start over");

		expect([value({ label: "What" }), value({ label: "Day" })]).toStrictEqual(["", MORNING]);
	},
);

forms.it(
	"the day that she picked herself stays, and nobody is said to have changed it",
	[expenses],
	function* ({ text, timePasses, turns, types, value }) {
		yield* types("What", "Bread");
		yield* types("Day", "1969-12-24");
		yield* timePasses("1 day");
		yield* turns();
		expect([value({ label: "What" }), value({ label: "Day" })]).toStrictEqual(["Bread", "1969-12-24"]);
		expect(text()).not.toContain("Somebody changed");
	},
);

forms.it("what she began for a day that she had gone to stays with that day", [expenses], function* ({ timePasses, turns, types, value }) {
	yield* timePasses("1 day");
	yield* types("What", "Bread");
	yield* turns();
	expect([value({ label: "What" }), value({ label: "Day" })]).toStrictEqual(["", MORNING]);
});

forms.it(
	"in a journal what she began to write about one day is not the text of the next",
	[
		shows((server) => {
			const Form = form(server.saves(Entry), (entry, { save }) => [entry.text("Text"), save("Save")]);
			return (h, turn) => Form(h, { day: turn === 1 ? MORNING : EVENING });
		}),
	],
	function* ({ timePasses, turns, types, value }) {
		yield* types("Text", "Fireworks");
		yield* timePasses("1 day");
		yield* turns();
		expect(value({ label: "Text" })).toBe("");
		yield* turns();
		expect(value({ label: "Text" })).toBe("Fireworks");
	},
);
