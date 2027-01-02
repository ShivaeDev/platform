import { Effect, Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Text = Schema.Trim.check(Schema.isNonEmpty({ message: "Write a name" }));
export const Ingredient = Schema.Struct({
	foodId: Schema.String,
	grams: Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: 1 }, { unit: "g" })),
	id: Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
	note: Schema.NullOr(Schema.String),
});
const Step = Schema.Union([
	Schema.Struct({ kind: Schema.Literal("bake"), minutes: Schema.Int }),
	Schema.Struct({ kind: Schema.Literal("mix"), tools: Schema.Array(Schema.Struct({ name: Text })) }),
]);
// A cook book's recipe: two lists of records, one of them with cases and with a list inside.
export const Recipe = Schema.Struct({
	id: Schema.String,
	ingredients: Schema.Array(Ingredient).check(Schema.isMaxLength(4)),
	steps: Schema.Array(Step),
	title: Text,
});

export const FOODS = Array.from({ length: 40 }, (_, at) => [`food-${at}`, `Food ${at}`, `slug-${at}`] as const);

interface Page {
	readonly foods?: readonly (readonly [id: string, name: string, slug?: string])[];
	readonly ingredients?: (typeof Recipe.Type)["ingredients"];
	readonly itself?: boolean;
}

// Once the page moves on, somebody else has saved these `ingredients`. A form that saves by `itself` has no button for it.
export function recipePage(pie: typeof Recipe.Type, { foods = FOODS, ingredients = pie.ingredients, itself = false }: Page = {}) {
	return shows((server) => {
		const Form = form(server.saves(Recipe), (fields, { autosave, save }) => [
			fields.title("Title"),
			fields.ingredients("Ingredients", "Ingredient", (each) => [each.foodId("Food", foods), each.grams("Amount"), each.note("Note")]),
			fields.steps("Steps", "Step", {
				bake: ["Bake", ({ minutes }) => minutes("Minutes")],
				mix: ["Mix", ({ tools }) => tools("Tools", "Tool", (tool) => tool.name("Tool"))],
			}),
			itself ? autosave() : save("Save"),
		]);
		return (h, turn) => Form(h, turn === 0 ? pie : { ...pie, ingredients });
	});
}
