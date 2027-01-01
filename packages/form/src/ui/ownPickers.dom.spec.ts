import { Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { colourPicker } from "#test/apps/colourPicker.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Colour = Schema.Literals(["red", "blue"]);
const Label = Schema.Struct({ colour: Colour, name: Schema.String });
const Calendar = Schema.Struct({ colour: Schema.NullOr(Colour), days: Schema.Int });

const label = shows((server) => {
	const Form = form(server.saves(Label), (row, { save }) => [row.name("Name"), row.colour.draw("Colour", colourPicker), save("Save")]);
	return (h) => Form(h);
});

forms.it(
	"a label is not saved before she picked its colour, and then with the one she picked",
	[label],
	function* ({ focused, got, presses, types }) {
		yield* types("Name (optional)", "Home");
		yield* presses("Save");
		expect(focused()).toBe("Red");
		expect(got()).toStrictEqual([]);

		yield* presses("Blue");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ colour: "blue", name: "Home" }]);
	},
);

const Space = Schema.Struct({
	kinds: Schema.Array(Colour).check(Schema.isMinLength(1, { message: "Pick at least one" })),
	name: Schema.String,
});
const space = shows((server) => {
	const Form = form(server.saves(Space), (row, { save }) => [row.name("Name"), row.kinds("Colours", { blue: "Blue", red: "Red" }), save("Save")]);
	return (h) => Form(h);
});

forms.it("where she has to pick several, a refused save brings her to the first of them", [space], function* ({ focused, presses }) {
	yield* presses("Save");

	expect(focused()).toBe("Red");
});

const calendar = shows((server) => {
	const Form = form(server.saves(Calendar), (row, { save }) => [
		row.colour.draw("Colour", colourPicker),
		row.days.draw("Days", ({ h, set, value }) => Button(h, `A week, now ${value}`).on("click", set(7))),
		save("Save"),
	]);
	return (h) => Form(h, { colour: "red", days: 1 });
});

forms.it("the same picker takes the colour of a calendar away, and one for a number puts a number there", [calendar], function* ({ got, presses }) {
	yield* presses("No colour");
	yield* presses("A week, now 1");
	yield* presses("Save");

	expect(got()).toStrictEqual([{ colour: null, days: 7 }]);
});
