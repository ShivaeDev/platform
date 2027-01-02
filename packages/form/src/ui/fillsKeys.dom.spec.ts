import { Schema } from "effect";
import { expect } from "vitest";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Hours = Schema.Struct({ closes: Schema.Int, opens: Schema.Int });
const Fair = Schema.Struct({
	hours: Schema.Record(Schema.Literals(["sat", "sun"]), Schema.optionalKey(Hours)),
	id: Schema.String,
	points: Schema.Record(Schema.String, Schema.Int),
	prices: Schema.Record(Schema.Literals(["adult", "child"]), Schema.Int),
});
const fair: typeof Fair.Type = { hours: { sat: { closes: 18, opens: 9 } }, id: "f", points: { b: 2 }, prices: { adult: 10, child: 5 } };
const PLAYERS = [
	["a", "Ada"],
	["b", "Bo"],
] as const;
const page = shows((server) => {
	const Form = form(server.saves(Fair), (fields, { h, save, set }) => {
		function button(words: string, press: never) {
			return h.button.attr("type", "button").on("click", press).children(words);
		}
		return [
			fields.hours.each("Hours", { sat: "Saturday", sun: "Sunday" }, (day) => [day.opens("Opens"), day.closes("Closes")]),
			fields.points.each("Points", PLAYERS),
			fields.prices.each("Prices", { adult: "Adult", child: "Child" }),
			h.p(`Reads ${JSON.stringify([fields.prices.value, fields.hours.value])}`),
			button("Adults pay 12", set({ prices: { adult: 12 } })),
			button("Adults pay 12, in full", set({ prices: { ...fields.prices.value, adult: 12 } })),
			button("Ada has 7", set({ points: { a: 7 } })),
			button("Closed on Saturday", set({ hours: { sat: undefined, sun: { closes: 12, opens: 8 } } })),
			save("Save"),
		];
	});
	return (h) => Form(h, fair);
});

for (const how of ["Adults pay 12", "Adults pay 12, in full"]) {
	forms.it(`"${how}" leaves what she is still writing for another key`, [page], function* ({ got, presses, types, value }) {
		yield* types("Child", "six");
		yield* types("Bo", "many");
		yield* presses(how);
		yield* presses("Ada has 7");
		expect(["Adult", "Child", "Ada", "Bo"].map((label) => value({ label }))).toStrictEqual(["12", "six", "7", "many"]);
		yield* types("Child", "6");
		yield* types("Bo", "3");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...fair, points: { a: 7, b: 3 }, prices: { adult: 12, child: 6 } }]);
	});
}

forms.it("a button empties one key and fills another", [page], function* ({ got, presses }) {
	yield* presses("Closed on Saturday");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...fair, hours: { sun: { closes: 12, opens: 8 } } }]);
});

forms.it("a table whose keys the schema lists is read without what is not right yet", [page], function* ({ text, types }) {
	yield* types("Child", "six");
	expect(text()).toContain('Reads [{"adult":10},{"sat":{"closes":18,"opens":9}}]');
});

const drawn = shows((server) => {
	const Form = form(server.saves(Fair), (fields, { save }) => [
		fields.hours.each("Hours", { sat: "Saturday", sun: "Sunday" }, (day) => [day.opens("Opens"), day.closes("Closes")]),
		fields.points.each("Points", PLAYERS),
		fields.prices.draw("Prices", ({ h, set, value }) =>
			h.button
				.attr("type", "button")
				.on("click", set({ adult: (value?.adult ?? 0) + 1, child: value?.child ?? 0 }))
				.children("One more"),
		),
		save("Save"),
	]);
	return (h) => Form(h, fair);
});
forms.it("a control of the app's own takes a table whose keys the schema lists", [drawn], function* ({ got, presses }) {
	yield* presses("One more");
	yield* presses("One more");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...fair, prices: { adult: 12, child: 5 } }]);
});
