import { expect } from "vitest";
import { foodAcrossDeploy } from "#test/apps/foodAcrossDeploy.ts";
import { type Recipe, recipePage } from "#test/apps/recipe.ts";
import { forms, holdsSaves } from "#test/page/formStory.ts";

const foods = ["Oats", "Milk", "Plum"].map((name) => [name, name] as const);
const oats = { foodId: "Oats", grams: 100, id: "a", note: null };
const milk = { foodId: "Milk", grams: 200, id: "b", note: null };
const plum = { foodId: "Plum", grams: 300, id: "c", note: null };
const pie: typeof Recipe.Type = { id: "pie", ingredients: [oats, milk, plum], steps: [], title: "Pie" };

forms.it(
	"after a save she types on in the row that she was in, also when she had removed the one above",
	[recipePage(pie, { foods })],
	function* ({ got, inHand, inRow, presses }) {
		yield* presses("Remove ingredient 1");
		yield* inRow("Ingredient 1").types("Amount (g)", "250");
		yield* inRow("Ingredient 1").pressesReturn("Amount (g)");

		expect(got()).toStrictEqual([{ ...pie, ingredients: [{ ...milk, grams: 250 }, plum] }]);
		expect(inHand()).toBe("Ingredient 1, Amount (g): 250");
	},
);

forms.it(
	"she is still in her row when somebody removes the one above it",
	[recipePage(pie, { foods, ingredients: [milk, plum] })],
	function* ({ inHand, inRow, turns }) {
		yield* inRow("Ingredient 2").stepsInto("Amount (g)");
		yield* turns();
		expect(inHand()).toBe("Ingredient 1, Amount (g): 200");
	},
);

forms.it(
	"a form that saves by itself leaves her in the new row that it saves, and blames what she has not written there only once she goes on elsewhere",
	[recipePage(pie, { foods, itself: true }), holdsSaves],
	function* ({ answers, got, inHand, inRow, invalid, presses, types }) {
		yield* presses("Add ingredient");
		yield* inRow("Ingredient 4").picks("Oats");
		expect(invalid()).toStrictEqual([]);
		yield* inRow("Ingredient 4").types("Amount (g)", "50");
		yield* inRow("Ingredient 4").stepsInto("Note (optional)");
		yield* answers();
		expect(got()).toMatchObject([{ ingredients: [oats, milk, plum, { foodId: "Oats", grams: 50 }] }]);
		expect(inHand()).toBe("Ingredient 4, Note (optional): ");

		yield* presses("Remove ingredient 4");
		yield* answers();
		yield* presses("Add ingredient");
		yield* types("Title", "Cake");
		expect(invalid()).toStrictEqual(["Food", "Amount (g)"]);
	},
);

forms.it(
	"a row that she removed from a form that saves by itself can be put back after that save, with what she wrote in it",
	[recipePage(pie, { foods, itself: true })],
	function* ({ focused, got, inRow, presses }) {
		yield* inRow("Ingredient 1").types("Amount (g)", "150");
		yield* presses("Remove ingredient 1");
		expect(got().at(-1)).toStrictEqual({ ...pie, ingredients: [milk, plum] });
		expect(focused()).toBe("Put back ingredient 1");
		yield* presses("Put back ingredient 1");

		expect(got().at(-1)).toStrictEqual({ ...pie, ingredients: [{ ...oats, grams: 150 }, milk, plum] });
	},
);

forms.it(
	"who has to choose between two lists reads which rows the other one wrote, and is asked before her own go",
	[recipePage(pie, { foods, ingredients: [oats, { ...milk, grams: 180, note: "cold" }] })],
	function* ({ focused, inRow, presses, settle, text, turns, within }) {
		yield* inRow("Ingredient 3").types("Amount (g)", "333");
		yield* turns();
		expect(text()).toContain("2 rows\nIngredient 2: Milk, 180, cold");
		yield* presses("Take theirs");
		yield* within({ name: "Give up your text?", role: "alertdialog" }).click({ name: "Take theirs", role: "button" });
		yield* settle();
		expect(text()).not.toContain("Ingredient 3");
		expect(focused()).toBe("Save");
	},
);

forms.it(
	"what she wrote before a deploy is saved after it, with the default of a new field that the form does not ask for",
	[foodAcrossDeploy],
	function* ({ got, inRow, presses, turns }) {
		yield* inRow("Portion 1").types("Amount", "50");
		yield* presses("Add portion");
		yield* inRow("Portion 2").types("Called", "Cup");
		yield* inRow("Portion 2").types("Amount", "20");
		yield* turns();
		yield* presses("Keep mine");
		yield* presses("Save");

		const portions = [
			{ grams: 50, label: "Bowl", note: null, unit: "g" },
			{ grams: 20, label: "Cup", note: null, unit: "g" },
		];
		expect(got()).toStrictEqual([{ id: "1", portions }]);
	},
);
