import { Schema } from "effect";
import { expect } from "vitest";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Visit = Schema.Struct({ at: Schema.Int });
const Plan = Schema.Struct({
	g: Schema.Struct({ names: Schema.Record(Schema.String, Schema.String), note: Schema.String }),
	id: Schema.String,
	rows: Schema.Array(Schema.Struct({ n: Schema.Record(Schema.String, Schema.Int), pick: Schema.Literals(["a", "b"]) })),
	visits: Schema.Record(Schema.Literals(["mon", "tue"]), Schema.Array(Visit)),
	words: Schema.NullOr(Schema.Record(Schema.String, Schema.String)),
});
const plan: typeof Plan.Type = {
	g: { names: { x: "X", y: "Y" }, note: "n" },
	id: "a",
	rows: [{ n: { x: 1, y: 2 }, pick: "a" }],
	visits: { mon: [{ at: 1 }], tue: [{ at: 2 }] },
	words: null,
};
const NAMED = [
	["x", "Ex"],
	["y", "Why"],
] as const;
const page = shows((server) => {
	const Form = form(server.saves(Plan), (fields, { h, save, set }) => [
		fields.g.names.each("Names", NAMED),
		fields.g.note("Note"),
		fields.rows("Rows", "Row", (row) => [row.n.each("N", NAMED), row.pick("Pick", { a: "Aa", b: "Bb" }, { sets: () => ({ n: { x: 9 } }) })]),
		fields.visits.each("Visits", { mon: "Mon", tue: "Tue" }, "Visit", (visit) => visit.at("At")),
		fields.words.each("Words", NAMED),
		h.button
			.attr("type", "button")
			.on("click", set({ g: { names: { y: "YY" }, note: "m" }, visits: { mon: [{ at: 5 }, { at: 6 }] }, words: { x: "new" } }))
			.children("Go"),
		save("Save"),
	]);
	return (h) => Form(h, plan);
});
forms.it(
	"a button and a choice fill keys of tables in a group, in a row, of lists and where there was no table",
	[page],
	function* ({ got, inRow, presses, reloads }) {
		yield* inRow("Row 1").picks("Bb");
		yield* presses("Go");
		yield* reloads();
		yield* presses("Save");
		expect(got()).toStrictEqual([
			{
				g: { names: { x: "X", y: "YY" }, note: "m" },
				id: "a",
				rows: [{ n: { x: 9, y: 2 }, pick: "b" }],
				visits: { mon: [{ at: 5 }, { at: 6 }], tue: [{ at: 2 }] },
				words: { x: "new" },
			},
		]);
	},
);
