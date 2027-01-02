import { expect } from "vitest";
import { type Recipe, recipePage } from "#test/apps/recipe.ts";
import { forms, holdsSaves } from "#test/page/formStory.ts";

const ingredients = [
	{ foodId: "food-1", grams: 100, id: "a", note: null },
	{ foodId: "food-2", grams: 200, id: "b", note: "ripe" },
];
const pie: typeof Recipe.Type = { id: "pie", ingredients, steps: [{ kind: "bake", minutes: 40 }], title: "Pie" };

forms.it(
	"she changes one ingredient, removes another and adds a third, hears which row lacks what, and the untouched rest is saved as it was",
	[recipePage(pie)],
	function* ({ focused, got, inRow, presses, said }) {
		yield* presses("Remove ingredient 1");
		expect(focused()).toBe("Put back ingredient 1");
		yield* inRow("Ingredient 1").types("Amount (g)", "250");
		yield* presses("Add ingredient");
		expect(focused()).toBe("Food");
		yield* inRow("Ingredient 2").types("Amount (g)", "9000");
		yield* presses("Save");
		expect(said()).toBe("Ingredient 2, Food: Pick one. 1 more to fix.");

		yield* inRow("Ingredient 2").finds("Food", "slug-33");
		yield* inRow("Ingredient 2").types("Amount (g)", "30");
		yield* presses("Save");

		expect(got()).toStrictEqual([
			{
				...pie,
				ingredients: [
					{ ...ingredients[1], grams: 250 },
					{ foodId: "food-33", grams: 30, id: expect.stringMatching(/^[\da-f-]{36}$/u), note: null },
				],
			},
		]);
	},
);

forms.it(
	"she puts the rows in another order with the keyboard, and what she wrote goes with its row",
	[recipePage(pie)],
	function* ({ focused, got, inRow, moves, presses }) {
		yield* inRow("Ingredient 2").types("Amount (g)", "250");
		yield* presses("Move ingredient 2");
		yield* presses("Move ingredient 1");
		expect(moves()).toBe("Food 2 is now 1 of 2.");
		expect(inRow("Ingredient 1").value("Amount (g)")).toBe("250");
		expect(focused()).toBe("Move ingredient 1");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ ...pie, ingredients: [{ ...ingredients[1], grams: 250 }, ingredients[0]] }]);
	},
);

forms.it("a step that is one of several kinds holds a list of its own", [recipePage(pie)], function* ({ got, inRow, presses }) {
	yield* presses("Add step");
	yield* inRow("Step 2").picks("Mix");
	yield* presses("Add tool");
	yield* inRow("Tool 1").types("Tool", "Whisk");
	yield* presses("Add tool");
	yield* inRow("Tool 2").types("Tool", "Bowl");
	yield* presses("Remove tool 1");
	yield* presses("Save");

	expect(got()).toStrictEqual([{ ...pie, steps: [...pie.steps, { kind: "mix", tools: [{ name: "Bowl" }] }] }]);
});

forms.it(
	"what she wrote into a row stays in that row through a reload, also when somebody removed the row above it, and she is asked whose list to save",
	[recipePage(pie, { ingredients: ingredients.slice(1) })],
	function* ({ got, inRow, presses, reloads, text, turns }) {
		yield* inRow("Ingredient 2").types("Note (optional)", "very ripe");
		yield* reloads();
		expect(inRow("Ingredient 2").value("Note (optional)")).toBe("very ripe");
		yield* turns();
		expect(text()).toContain("Somebody changed Ingredients while you were writing.");
		yield* presses("Keep mine");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ ...pie, ingredients: [ingredients[0], { ...ingredients[1], note: "very ripe" }] }]);
	},
);

forms.it(
	"an amount she wrote stays hers when somebody removes the row above, also where the row that is now in that place has the same amount",
	[recipePage(pie, { ingredients: ingredients.slice(1) })],
	function* ({ got, inRow, presses, turns }) {
		yield* inRow("Ingredient 1").types("Amount (g)", "200");
		yield* turns();
		expect(inRow("Ingredient 1").value("Amount (g)")).toBe("200");
		yield* presses("Keep mine");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ ...pie, ingredients: [{ ...ingredients[0], grams: 200 }, ingredients[1]] }]);
	},
);

forms.it(
	"what she writes in one row while the save of another runs is kept, and so is what was just saved",
	[holdsSaves, recipePage(pie)],
	function* ({ answers, inRow, presses }) {
		yield* inRow("Ingredient 1").types("Amount (g)", "150");
		yield* presses("Save");
		yield* inRow("Ingredient 2").types("Amount (g)", "250");
		yield* answers();
		expect(inRow("Ingredient 1").value("Amount (g)")).toBe("150");
		expect(inRow("Ingredient 2").value("Amount (g)")).toBe("250");
	},
);

forms.it(
	"a row that she removed comes back in its place with what she had written in it, also after a reload",
	[recipePage(pie)],
	function* ({ focused, got, inRow, presses, reloads }) {
		yield* inRow("Ingredient 1").types("Amount (g)", "250");
		yield* presses("Remove ingredient 1");
		yield* reloads();
		yield* presses("Put back ingredient 1");
		expect(focused()).toBe("Food");
		expect(inRow("Ingredient 1").value("Amount (g)")).toBe("250");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ ...pie, ingredients: [{ ...ingredients[0], grams: 250 }, ingredients[1]] }]);
	},
);

forms.it(
	"the button that brings a row back stands where the row stood, also when it was the only one",
	[recipePage(pie)],
	function* ({ got, inRow, presses, text }) {
		yield* presses("Remove ingredient 2");
		expect(text()).toMatch(/Ingredient 1.*Put back ingredient 2.*Add ingredient/su);
		yield* presses("Remove ingredient 1");
		expect(text()).toContain("Put back ingredient 1");
		yield* presses("Put back ingredient 1");
		yield* presses("Put back ingredient 2");
		expect(inRow("Ingredient 2").value("Amount (g)")).toBe("200");
		yield* presses("Remove ingredient 1");
		expect(text()).toMatch(/Put back ingredient 1.*Ingredient 1.*Add ingredient/su);
		yield* presses("Put back ingredient 1");
		yield* inRow("Ingredient 1").types("Amount (g)", "101");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...pie, ingredients: [{ ...ingredients[0], grams: 101 }, ingredients[1]] }]);
	},
);

forms.it(
	"a new row blames nobody for what is not written yet, until she tries to save again",
	[recipePage(pie)],
	function* ({ invalid, presses, types }) {
		yield* types("Title", "");
		yield* presses("Save");
		yield* presses("Add ingredient");
		expect(invalid()).toStrictEqual(["Title"]);
		yield* presses("Save");
		expect(invalid()).toStrictEqual(["Title", "Food", "Amount (g)"]);
	},
);

forms.it(
	"what she writes while a save runs leaves the rows that were sent as she wrote them",
	[recipePage(pie), holdsSaves],
	function* ({ answers, got, inRow, presses }) {
		yield* inRow("Ingredient 1").types("Amount (g)", "150");
		yield* presses("Add ingredient");
		yield* inRow("Ingredient 3").finds("Food", "slug-33");
		yield* inRow("Ingredient 3").types("Amount (g)", "30");
		yield* presses("Save");
		yield* inRow("Ingredient 3").types("Note (optional)", "fresh");
		yield* answers();
		expect(inRow("Ingredient 1").value("Amount (g)")).toBe("150");
		expect(inRow("Ingredient 3").value("Amount (g)")).toBe("30");
		yield* presses("Save");

		const added = { foodId: "food-33", grams: 30, id: expect.any(String) };
		const [first, second] = ingredients;
		expect(got()).toStrictEqual([
			{ ...pie, ingredients: [{ ...first, grams: 150 }, second, { ...added, note: null }] },
			{ ...pie, ingredients: [{ ...first, grams: 150 }, second, { ...added, note: "fresh" }] },
		]);
	},
);

forms.it(
	"a row that is added after a refused save is not judged before she had a chance to write in it",
	[recipePage(pie)],
	function* ({ inRow, invalid, presses }) {
		yield* inRow("Ingredient 1").types("Amount (g)", "");
		yield* presses("Save");
		expect(invalid()).toStrictEqual(["Amount (g)"]);
		yield* presses("Add step");
		yield* presses("Add ingredient");
		expect(invalid()).toStrictEqual(["Amount (g)"]);
		yield* presses("Save");
		expect(invalid().length).toBeGreaterThan(1);
	},
);

forms.it(
	"she is asked before the list of somebody else takes the place of the rows that she wrote",
	[recipePage(pie, { ingredients: ingredients.slice(1) })],
	function* ({ dialog, focused, inRow, presses, text, turns }) {
		yield* inRow("Ingredient 1").types("Amount (g)", "250");
		yield* turns();
		yield* presses("Take theirs");
		expect(text()).toContain("What you wrote is then gone.");
		yield* dialog({ name: "Give up your text?", role: "alertdialog" }).click({ name: "Take theirs", role: "button" });
		expect(inRow("Ingredient 1").value("Amount (g)")).toBe("200");
		expect(focused()).toBe("Save");
	},
);

forms.it(
	"she picks by the name alone, and only two foods of the same name say what tells them apart",
	[
		recipePage(pie, {
			foods: [
				["food-1", "Oats", "whole grain"],
				["cow", "Milk", "from a cow"],
				["oat", "Milk", "from oats"],
			],
		}),
	],
	function* ({ got, inRow, presses }) {
		yield* inRow("Ingredient 1").picks("Oats");
		yield* inRow("Ingredient 2").picks("Milk, from oats");
		yield* presses("Save");
		expect(got()).toMatchObject([{ ingredients: [{ foodId: "food-1" }, { foodId: "oat" }] }]);
	},
);
