import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

// A table for each kind of value that one may hold, each with a hint after what the value takes.
const Cases = Schema.Union([Schema.Struct({ kind: Schema.Literal("fixed"), price: Schema.Int }), Schema.Struct({ kind: Schema.Literal("free") })]);
const PlayerId = Schema.TemplateLiteral(["p-", Schema.String]);
const All = Schema.Struct({
	cases: Schema.Record(Schema.String, Cases),
	dates: Schema.Record(Schema.String, Schema.DateTimeUtc),
	flags: Schema.Record(Schema.String, Schema.Boolean),
	id: Schema.String,
	maybe: Schema.Record(Schema.String, Schema.Struct({ note: Schema.optionalKey(Schema.String) })),
	nums: Schema.Record(Schema.Int, Schema.Finite),
	picks: Schema.Record(Schema.String, Schema.Array(Schema.Literals(["a", "b"]))),
	players: Schema.Record(PlayerId, Schema.Int),
	tables: Schema.Record(Schema.String, Schema.Record(Schema.String, Schema.Int)),
	texts: Schema.Record(Schema.String, Schema.Array(Schema.String)),
	trims: Schema.Record(Schema.Trim, Schema.Trim),
});
export const everyKind: typeof All.Type = {
	cases: {},
	dates: {},
	flags: {},
	id: "1",
	maybe: {},
	nums: {},
	picks: {},
	players: {},
	tables: {},
	texts: {},
	trims: {},
};
const AB = [
	["a", "Ada"],
	["b", "Bo"],
] as const;
const PP = [
	["p-1", "One"],
	["p-2", "Two"],
] as const;
export const everyKindPage = shows((server) => {
	const Form = form(server.saves(All), (x, { save }) => [
		x.cases.each("Cases", AB, { fixed: ["Fixed", ({ price }) => price("Price")], free: "Free" }, { hint: "H cases" }),
		x.dates.each("Dates", AB, { hint: "H dates", label: "hidden", zone: "Europe/Berlin" }),
		x.flags.each("Flags", AB, { hint: "H flags" }),
		x.maybe.each("Maybes", AB, (r) => r.note("Note"), { hint: "H maybes" }),
		x.nums.each(
			"Nums",
			[
				[1, "N one"],
				[2, "N two"],
			],
			{ hint: "H nums", label: "hidden" },
		),
		x.picks.each("Picks", AB, { a: "Aa", b: "Bb" }, { hint: "H picks" }),
		x.players.each("Players", PP, { hint: "H players" }),
		x.tables.each("Tables", AB, "Inner", (i) => [i.key("Inner key"), i.value("Inner value")], { hint: "H tables" }),
		x.texts.each("Texts", AB, { hint: "H texts" }),
		x.trims.each("Trims", AB, { hint: "H trims", suggests: [["@x", "X"]] }),
		save("Save"),
	]);
	return (h) => Form(h, everyKind);
});
