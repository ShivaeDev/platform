import { Schema } from "effect";
import { isUniqueBy } from "@shivaedev/contract/isUniqueBy.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const ItemId = Schema.String.pipe(Schema.brand("ItemId"));
const LanguageId = Schema.String.pipe(Schema.brand("LanguageId"));
const Amount = Schema.Int.check(Schema.isBetween({ maximum: 99, minimum: 1 }));

// A bakery with the two kinds of table: what somebody picks the keys of, and a text for each language that the page names.
export const Bakery = Schema.Struct({
	helpers: Schema.Array(Schema.Struct({ who: Schema.String })).check(isUniqueBy(({ who }) => who, { message: "This person helps already" })),
	id: Schema.String,
	needs: Schema.Record(ItemId, Amount),
	title: Schema.String,
	welcome: Schema.Record(LanguageId, Schema.String),
});
export const [flour, salt, yeast] = [ItemId.make("flour"), ItemId.make("salt"), ItemId.make("yeast")];
export const [de, en, nl] = [LanguageId.make("de"), LanguageId.make("en"), LanguageId.make("nl")];
const ITEMS = [
	[flour, "Flour"],
	[salt, "Salt"],
	[yeast, "Yeast"],
] as const;
const LANGUAGES = [
	[de, "German"],
	[en, "English"],
] as const;
export const bakery: typeof Bakery.Type = {
	helpers: [],
	id: "b",
	needs: { [flour]: 4, [salt]: 1 },
	title: "Bread",
	welcome: { [de]: "Hallo", [en]: "Hello" },
};

interface Around {
	readonly byItself?: boolean;
	readonly items?: readonly (readonly [typeof ItemId.Type, string])[];
	readonly languages?: readonly (readonly [typeof LanguageId.Type, string])[];
	readonly readOnly?: boolean;
	readonly startAt?: string;
}

// The page as it is at first and after each time it moves on.
export function bakeryPage(...turns: readonly (Around & Partial<typeof Bakery.Type>)[]) {
	return shows((server) => {
		const Form = form(
			server.saves(Bakery),
			(
				fields,
				{ autosave, h, save, set },
				{ byItself = false, items = ITEMS, languages = LANGUAGES }: Pick<Around, "byItself" | "items" | "languages">,
			) => [
				fields.title("Title"),
				fields.needs("Needs", "Item", (row) => [row.key("Which", items), row.value("Amount")]),
				fields.welcome.each("Welcome", languages),
				fields.helpers("Helpers", "Helper", (each) => each.who("Who")),
				h.button
					.attr("type", "button")
					.on("click", set({ welcome: { [de]: "Moin" } }))
					.children("Greet"),
				h.button
					.attr("type", "button")
					.on("click", set({ welcome: { ...fields.welcome.value, [de]: "Moin" } }))
					.children("Greet in German"),
				byItself ? autosave("Saves by itself") : save("Save"),
			],
		);
		return (h, turn) => Form(h, { ...bakery, ...turns[Math.min(turn, turns.length - 1)] });
	});
}
