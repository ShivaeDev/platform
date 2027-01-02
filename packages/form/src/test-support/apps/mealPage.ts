import { Schema } from "effect";
import { Button } from "@shivaedev/kit/Button.ts";
import { FOODS, Ingredient, Recipe } from "#test/apps/recipe.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Meal = Schema.Struct({
	id: Schema.String,
	items: Recipe.fields.ingredients.check(Schema.isMinLength(1)),
	steps: Schema.Array(
		Schema.Union([
			Schema.Struct({
				best: Schema.NullOr(Schema.String),
				kind: Schema.Literal("mix"),
				tools: Schema.Array(Schema.Struct({ id: Ingredient.fields.id, name: Schema.String })),
			}),
			Schema.Struct({ id: Ingredient.fields.id, kind: Schema.Literal("rest") }),
		]),
	),
});
const saved = [
	{ foodId: "food-1", grams: 60, id: "a", note: null },
	{ foodId: "food-2", grams: 200, id: "b", note: "warm" },
];
// A meal with buttons of the page that add rows and copy them.
export const mealPage = shows((server) => {
	const Form = form(server.saves(Meal), ({ items, steps }, { h, save }) => [
		items("Items", "Item", (each) => [each.foodId("Food", FOODS), each.grams("Amount"), each.note("Note")]),
		steps("Steps", "Step", {
			mix: [
				"Mix",
				({ best, tools }) => [
					tools("Tools", "Tool", (tool) => tool.name("Tool")),
					best("Best", [[null, "None"], ...tools.value.map(({ id, name }) => [id, name] as const)]),
				],
			],
			rest: "Rest",
		}),
		Button(h, "Copy the steps").on("click", steps.add(steps.value)),
		Button(h, "Copy the first item").on("click", items.add(items.value.slice(0, 1))),
		Button(h, "Add my usual").on("click", items.add(saved)),
		Button(h, "Add milk").on("click", items.add([{ foodId: "food-3" }])),
		Button(h, "Add a mix").on("click", steps.add([{ best: "t", kind: "mix", tools: [{ id: "t", name: "Whisk" }] }, { kind: "rest" }])),
		save("Save"),
	]);
	return (h) => Form(h, { id: "1" });
});
