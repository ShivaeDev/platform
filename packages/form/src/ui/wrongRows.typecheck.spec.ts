import type { Html } from "effect/ui/html";
import type { Saves } from "#test/apps/exercise.ts";
import type { Recipe } from "#test/apps/recipe.ts";
import { form } from "#ui/form.ts";

declare const h: Html.H<never>;
declare const save: Saves<typeof Recipe, void>;

const Whole = form(save, (recipe) => [
	recipe.title("Title"),
	recipe.ingredients("Ingredients", "Ingredient", ({ foodId, grams, note }) => [foodId("Food"), grams("Amount"), note("Note")]),
	recipe.steps("Steps", "Step", {
		bake: ["Bake", ({ minutes }) => minutes("Minutes")],
		mix: ["Mix", ({ tools }) => tools("Tools", "Tool", ({ name }) => name("Tool"))],
	}),
]);
Whole(h, { id: "pie" });

form(save, (recipe) => [
	// @ts-expect-error A list says what stands in each row.
	recipe.ingredients("Ingredients"),
	// @ts-expect-error The rows have no such field.
	recipe.ingredients("Ingredients", "Ingredient", (each) => [each.foodId("Food"), each.gram("Amount"), each.note("Note")]),
	// @ts-expect-error Each kind of row says what it asks.
	recipe.steps("Steps", "Step", { bake: ["Bake", ({ minutes }) => minutes("Minutes")] }),
]);
form(save, (recipe) => [
	// @ts-expect-error A new row could not be saved without its amount.
	recipe.ingredients("Ingredients", "Ingredient", (each) => [each.foodId("Food"), each.note("Note")]),
]);
