import { Effect, Schema } from "effect";
import { isUniqueBy } from "@shivaedev/contract/isUniqueBy.ts";
import { form } from "#ui/form.ts";

function asks<F extends Schema.Struct.Fields>(fields: F) {
	return { name: "ask", payload: Schema.Struct(fields), run: () => Effect.void };
}
const ItemId = Schema.String.pipe(Schema.brand("ItemId"));
const ShopId = Schema.String.pipe(Schema.brand("ShopId"));
declare const items: readonly { readonly id: typeof ItemId.Type; readonly name: string }[];
declare const shops: readonly (readonly [typeof ShopId.Type, string])[];
const pairs = items.map(({ id, name }) => [id, name] as const);
const Size = Schema.Literals(["s", "l"]);
const SIZES = { l: "Large", s: "Small" };
const Amounts = Schema.Record(ItemId, Schema.Int);
const Hours = Schema.Struct({ closes: Schema.Int, opens: Schema.Int });
const Person = Schema.Struct({ leads: Schema.Boolean, personId: Schema.String });

// Keys of every kind, wherever a table may stand.
form(asks({ x: Schema.Record(Size, Schema.Int) }), ({ x }) => [x.each("X", SIZES)]);
form(asks({ x: Schema.Record(Size, Schema.Int) }), ({ x }) => [x.each("X", SIZES, { hint: "Each" })]);
form(asks({ x: Schema.Record(Size, Schema.optionalKey(Schema.Boolean)) }), ({ x }) => [x.each("X", SIZES)]);
form(asks({ x: Amounts }), ({ x }) => [
	x.each(
		"X",
		items.map(({ id, name }) => [id, name]),
	),
]);
form(asks({ x: Amounts }), ({ x }) => [x("X", "Y", ({ key, value }) => [key("K", pairs), value("V")])]);
form(asks({ x: Schema.NullOr(Amounts) }), ({ x }) => [x.each("X", pairs)]);
form(asks({ x: Schema.Record(Schema.Int, Schema.Int) }), ({ x }) => [x.each("X", [[1, "One"]])]);
form(asks({ x: Schema.Record(Schema.TemplateLiteral(["a-", Schema.String]), Schema.Int) }), ({ x }) => [x.each("X", [["a-1", "One"]])]);
form(asks({ x: Schema.Array(Schema.Struct({ y: Amounts })) }), ({ x }) => [x("X", "Row", ({ y }) => y.each("Y", pairs))]);
form(asks({ x: Schema.Record(ShopId, Amounts) }), ({ x }) => [x.each("X", shops, "Item", ({ key, value }) => [key("K", pairs), value("V")])]);
form(asks({ x: Schema.Record(ShopId, Schema.Array(Size)) }), ({ x }) => [x.each("X", shops, SIZES)]);

// @ts-expect-error a table in each shop, and its keys are items and no shops
form(asks({ x: Schema.Record(ShopId, Amounts) }), ({ x }) => [x.each("X", shops, shops)]);
// @ts-expect-error nobody says what one of the several hours of a day is called
form(asks({ x: Schema.Record(Size, Schema.Array(Hours)) }), ({ x }) => [x.each("X", SIZES, (each) => each)]);
// @ts-expect-error no word for the large one
form(asks({ x: Schema.Record(Size, Schema.Int) }), ({ x }) => [x.each("X", { s: "Small" })]);
// @ts-expect-error the schema has no such size
form(asks({ x: Schema.Record(Size, Schema.Int) }), ({ x }) => [x.each("X", { l: "Large", m: "Medium", s: "Small" })]);
// @ts-expect-error the schema lists the sizes, so nobody adds one
form(asks({ x: Schema.Record(Size, Schema.Int) }), ({ x }) => [x("X", "Size", ({ value }) => value("V"))]);
// @ts-expect-error each size may be absent, and not all of them together
form(asks({ x: Schema.optionalKey(Schema.Record(Size, Schema.Int)) }), ({ x }) => [x.each("X", SIZES)]);
// @ts-expect-error hours are two times, and nobody says what each is called
form(asks({ x: Schema.Record(Size, Hours) }), ({ x }) => [x.each("X", SIZES)]);
// @ts-expect-error these are shops and no items
form(asks({ x: Amounts }), ({ x }) => [x.each("X", shops)]);
// @ts-expect-error a row that somebody adds asks for its item
form(asks({ x: Amounts }), ({ x }) => [x("X", "Item")]);
// @ts-expect-error each row has its item already
form(asks({ x: Amounts }), ({ x }) => [x.each("X", pairs, ({ key, value }) => [key("K", pairs), value("V")])]);
// @ts-expect-error neither a word for one row nor the keys
form(asks({ x: Amounts }), ({ x }) => [x("X")]);

// @ts-expect-error a wrong name among the options, also where a text may be missing
form(asks({ x: Schema.NullOr(Schema.String) }), ({ x }) => [x("X", { suggest: [["@a", "A"]] })]);
// @ts-expect-error a number has no suggestions
form(asks({ x: Schema.Int }), ({ x }) => [x("X", { suggests: [["@a", "A"]] })]);
// @ts-expect-error a third item says yes or no again
Schema.Array(Person).check(isUniqueBy(({ leads }) => leads));
Schema.Array(Person).check(isUniqueBy(({ leads, personId }) => (leads ? "leads" : [personId])));

// A button fills some keys of a table, also of one that has to hold every key, and no key or value that the schema lacks.
form(asks({ x: Schema.Record(Size, Schema.Int), y: Amounts }), ({ x, y }, { h, set }) => [
	x.each("X", SIZES),
	y.each("Y", pairs),
	h.button.on("click", set({ x: { l: 1 } })),
	h.button.on("click", set({ x: { ...x.value, l: 1, s: undefined } })),
	h.button.on("click", set({ y: { [ItemId.make("a")]: 1 } })),
	// @ts-expect-error the schema has no such size
	h.button.on("click", set({ x: { xl: 1 } })),
	// @ts-expect-error a word is no amount
	h.button.on("click", set({ x: { l: "one" } })),
]);
