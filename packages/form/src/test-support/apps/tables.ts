import { Schema } from "effect";
import { isUniqueBy } from "@shivaedev/contract/isUniqueBy.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const ItemId = Schema.String.pipe(Schema.brand("ItemId"));
export const [wood, stone] = [ItemId.make("wood"), ItemId.make("stone.grey")];
const ITEMS = [
	[wood, "Wood"],
	[stone, "Stone"],
] as const;
const Hours = Schema.Struct({ closes: Schema.Int, opens: Schema.Int }).check(
	Schema.makeFilter(({ closes, opens }) => closes > opens || "Closes before it opens"),
);
const DAYS = { mon: "Monday", tue: "Tuesday" };

const Shop = Schema.Struct({
	hours: Schema.Record(Schema.Literals(["mon", "tue"]), Schema.optionalKey(Hours)),
	id: Schema.String,
	stock: Schema.Record(ItemId, Hours),
});
export const shop: typeof Shop.Type = { hours: { mon: { closes: 18, opens: 8 } }, id: "shop", stock: { [stone]: { closes: 2, opens: 1 } } };
export function shopPage(...records: readonly (typeof Shop.Type)[]) {
	return shows((server) => {
		const Form = form(server.saves(Shop), (fields, { h, save, set }) => [
			fields.hours.each("Hours", DAYS, (day) => [day.opens("Opens"), day.closes("Closes")]),
			fields.stock.each("Stock", ITEMS, (open) => [open.opens("From"), open.closes("To")]),
			h.button
				.attr("type", "button")
				.on("click", set({ stock: { [wood]: { closes: 9, opens: 7 } } }))
				.children("As last year"),
			save("Save"),
		]);
		return (h, turn) => Form(h, records[Math.min(turn, records.length - 1)] ?? shop);
	});
}

const Notes = Schema.Struct({
	id: Schema.String,
	levels: Schema.optionalKey(Schema.Record(Schema.Int, Schema.Int)),
	tags: Schema.Array(Schema.Struct({ name: Schema.NonEmptyString })).check(
		isUniqueBy(({ name }) => name.toLowerCase(), { message: "This tag is there" }),
	),
	texts: Schema.Record(ItemId, Schema.String),
	words: Schema.Record(Schema.String, Schema.String),
});
export const notes: typeof Notes.Type = { id: "notes", tags: [], texts: { [wood]: "", [stone]: "Hard" }, words: {} };
export function notesPage(record: typeof Notes.Type) {
	return shows((server) => {
		const Form = form(server.saves(Notes), (fields, { save }) => [
			fields.words("Words", "Word", (word) => [word.key("Name"), word.value("Means")]),
			fields.levels("Levels", "Level", (level) => [level.key("Number"), level.value("Points")]),
			fields.texts.each("Texts", ITEMS),
			fields.tags("Tags", "Tag", (tag) => tag.name("Name")),
			save("Save"),
		]);
		return (h) => Form(h, record);
	});
}
