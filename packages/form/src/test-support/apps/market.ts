import { Schema } from "effect";
import { isUniqueBy } from "@shivaedev/contract/isUniqueBy.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Hours = Schema.Struct({ breaks: Schema.optionalKey(Schema.Struct({ at: Schema.Int })), closes: Schema.Int, opens: Schema.Int });
const Prize = Schema.Union([
	Schema.Struct({ coins: Schema.Int, kind: Schema.Literal("coins") }),
	Schema.Struct({ item: Schema.String, kind: Schema.Literal("item") }),
]);

// A market with everything that a list or a table may hold: a stock that somebody names, days that the page names, guests and prizes that come once.
export const Market = Schema.Struct({
	days: Schema.Record(Schema.String, Hours),
	guests: Schema.Array(Schema.Struct({ email: Schema.NonEmptyString })).check(
		isUniqueBy(({ email }) => email.toLowerCase(), { message: "She is invited already" }),
	),
	id: Schema.String,
	prizes: Schema.Array(Prize).check(isUniqueBy((prize) => (prize.kind === "item" ? prize.item : prize.kind))),
	stock: Schema.Record(Schema.String, Schema.Int),
	week: Schema.Record(Schema.Literals(["sat", "sun"]), Schema.NullOr(Schema.Struct({ closes: Schema.Int, opens: Schema.Int }))),
	words: Schema.NullOr(Schema.Record(Schema.String, Schema.String)),
});
const DAYS = [
	["mon", "Monday"],
	["tue", "Tuesday"],
] as const;
const LANGUAGES = [
	["de", "German"],
	["en", "English"],
] as const;
export const market: typeof Market.Type = {
	days: { mon: { closes: 17, opens: 9 } },
	guests: [{ email: "Ada@x" }],
	id: "m",
	prizes: [{ item: "cup", kind: "item" }],
	stock: { Mill: 4 },
	week: { sat: { closes: 14, opens: 10 }, sun: null },
	words: { de: "", en: "Hello" },
};

export function marketPage(around: Partial<typeof Market.Type> & { readonly startAt?: string } = {}) {
	return shows((server) => {
		const Form = form(server.saves(Market), (fields, { h, row, save, set }) => [
			fields.stock("Stock", "Shop", (shop) => [shop.key("Shop"), shop.value("Pieces")]),
			fields.days.each("Days", DAYS, (day) => [
				row(day.opens("Opens at"), day.closes("Closes at")),
				day.breaks("Has a break", (pause) => pause.at("Break at")),
			]),
			h.button
				.attr("type", "button")
				.on("click", set({ days: { mon: { closes: 20, opens: 8 }, tue: { closes: 20, opens: 8 } } }))
				.children("Long days"),
			fields.week.each("Weekend", { sat: "Saturday", sun: "Sunday" }, (day) => row(day.opens("Opens at"), day.closes("Closes at"))),
			fields.words.each("Words", LANGUAGES),
			fields.guests("Guests", "Guest", (guest) => guest.email("Email")),
			fields.prizes("Prizes", "Prize", {
				coins: ["Coins", ({ coins }) => coins("How many")],
				item: ["An item", ({ item }) => item("Item", [["cup", "Cup"]])],
			}),
			save("Save"),
		]);
		return (h) => Form(h, { ...market, ...around });
	});
}
