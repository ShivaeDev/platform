import { Schema } from "effect";
import { isUniqueBy } from "@shivaedev/contract/isUniqueBy.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const ItemId = Schema.String.pipe(Schema.brand("ItemId"));
const LevelId = Schema.String.pipe(Schema.brand("LevelId"));
const Amount = Schema.Int.check(Schema.isBetween({ maximum: 99, minimum: 1 }));

// What a workshop needs to make something: an amount of each of some items, and a line for each level of trust.
export const Recipe = Schema.Struct({
	flavor: Schema.Record(LevelId, Schema.String),
	id: Schema.String,
	needs: Schema.Record(ItemId, Amount),
	steps: Schema.Array(Schema.Struct({ kind: Schema.Literals(["cut", "glue", "paint"]), note: Schema.String })).check(
		isUniqueBy((step) => (step.kind === "cut" ? undefined : step.kind), { message: "This step comes once" }),
	),
	title: Schema.String,
});

export const [wood, stone] = [ItemId.make("wood"), ItemId.make("stone")];
export const [stranger, friend] = [LevelId.make("level.stranger"), LevelId.make("level.friend")];
const ITEMS = [
	[wood, "Wood"],
	[stone, "Stone"],
	[ItemId.make("iron"), "Iron"],
] as const;
const LEVELS = [
	[stranger, "Stranger"],
	[friend, "Friend"],
] as const;

export function workshopPage(table: typeof Recipe.Type, around: { readonly readOnly?: boolean; readonly startAt?: string } = {}) {
	return shows((server) => {
		const Form = form(server.saves(Recipe), (fields, { save }) => [
			fields.title("Title"),
			fields.needs("Needs", "Item", (row) => [row.key("Which", ITEMS), row.value("Amount")]),
			fields.flavor.each("Flavor", LEVELS),
			fields.steps("Steps", "Step", (step) => [step.kind("What", { cut: "Cut", glue: "Glue", paint: "Paint" }), step.note("Note")]),
			save("Save"),
		]);
		return (h) => Form(h, { ...table, ...around });
	});
}
