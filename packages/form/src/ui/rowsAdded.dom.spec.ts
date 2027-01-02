import { expect } from "vitest";
import { mealPage } from "#test/apps/mealPage.ts";
import { forms } from "#test/page/formStory.ts";

const made = expect.stringMatching(/^[\da-f-]{36}$/u);

forms.it(
	"rows that a button adds come after the one she is still writing, also through a reload, and are new records, not the ones they were copied from",
	[mealPage],
	function* ({ got, inRow, presses, reloads, text }) {
		yield* inRow("Item 1").types("Amount (g)", "150");
		yield* presses("Add my usual");
		expect(text()).toContain("Item 3 added");
		yield* presses("Add a mix");
		yield* presses("Copy the steps");
		yield* reloads();
		yield* inRow("Item 1").finds("Food", "slug-33");
		yield* inRow("Item 3").types("Amount (g)", "250");
		yield* presses("Save");

		expect(got()).toStrictEqual([
			{
				id: "1",
				items: [
					{ foodId: "food-33", grams: 150, id: made, note: null },
					{ foodId: "food-1", grams: 60, id: made, note: null },
					{ foodId: "food-2", grams: 250, id: made, note: "warm" },
				],
				steps: [
					{ best: made, kind: "mix", tools: [{ id: made, name: "Whisk" }] },
					{ id: made, kind: "rest" },
					{ best: made, kind: "mix", tools: [{ id: made, name: "Whisk" }] },
					{ id: made, kind: "rest" },
				],
			},
		]);
	},
);

forms.it(
	"what a button leaves out of a row is hers to write, an empty row gives its place, and one too many is said and not dropped",
	[mealPage],
	function* ({ inRow, invalid, presses, said, text }) {
		yield* presses("Add milk");
		expect(text()).not.toContain("Item 2");
		expect(invalid()).toStrictEqual([]);
		yield* presses("Save");
		expect(invalid()).toStrictEqual(["Amount (g)"]);
		yield* presses("Copy the first item");
		expect(inRow("Item 2").value("Amount (g)")).toBe("");
		yield* inRow("Item 1").types("Amount (g)", "200");
		yield* inRow("Item 2").types("Amount (g)", "20");
		yield* presses("Add my usual");
		yield* presses("Add my usual");
		expect(text()).toContain("Item 6");
		yield* presses("Save");
		expect(said()).toBe("Items: Leave at most 4.");
	},
);
