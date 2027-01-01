import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const LooseEnd = Schema.Struct({ id: Schema.String, title: Schema.Trim.check(Schema.isMinLength(1)), version: Schema.Int });

// Meander's loose ends, where each row opens its own form.
const looseEnds = shows((server) => {
	const Form = form(server.saves(LooseEnd), (entry, { save }, { about }: { readonly about: string }) => [entry.title(about), save(`Save ${about}`)]);
	const rows = [
		{ id: "ferry", title: "The ferry", version: 1 },
		{ id: "well", title: "The well", version: 4 },
	];
	return (h) => h.ul.children(rows.map((row) => h.li.key(row.id).children(Form(h, { ...row, about: row.id }))));
});

forms.it("two rows of a list have their form open at once, and each saves its own", [looseEnds], function* ({ got, presses, types, value }) {
	yield* types("well", "A dry well");
	expect(value({ label: "ferry" })).toBe("The ferry");

	yield* presses("Save well");

	expect(got()).toStrictEqual([{ id: "well", title: "A dry well", version: 4 }]);
});

const Grams = Schema.Finite.check(Schema.isBetween({ maximum: 5000, minimum: 1 }, { unit: "g" }));
const Portion = Schema.Struct({
	quantity: Schema.Union([
		Schema.Struct({ amount: Grams, certainty: Schema.Literal("exact") }),
		Schema.Struct({ amount: Grams, certainty: Schema.Literal("estimate"), low: Schema.NullOr(Grams) }),
		Schema.Struct({ amount: Schema.Finite, certainty: Schema.Literal("pieces") }),
	]),
});

// Marginalia starts a portion with what somebody usually eats of it.
const portion = shows((server) => {
	const Form = form(server.saves(Portion), (food, { save }) => [
		food.quantity("Certainty", {
			estimate: ["Estimate", ({ amount, low }) => [amount("Amount"), low("At least")]],
			exact: ["Exact", ({ amount }) => amount("Amount")],
			pieces: ["Pieces", ({ amount }) => amount("How many")],
		}),
		save("Log food"),
	]);
	return (h) => Form(h, { quantity: { amount: 150, certainty: "exact" } });
});

forms.it(
	"the usual amount of a food stays when she calls it an estimate, and 150 grams do not become 150 pieces",
	[portion],
	function* ({ got, picks, presses, types, value }) {
		yield* picks("Pieces");
		expect(value({ label: "How many" })).toBe("");

		yield* picks("Estimate");
		yield* types("At least (g, optional)", "100");
		yield* presses("Log food");

		expect(got()).toStrictEqual([{ quantity: { amount: 150, certainty: "estimate", low: 100 } }]);
	},
);

const Message = Schema.Struct({
	about: Schema.NullOr(Schema.Struct({ area: Schema.String, day: Schema.String })),
	body: Schema.Trim.check(Schema.isMinLength(1)),
	clientId: Schema.String,
	id: Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
});
const lunch = { area: "food", day: "2026-07-01" };

const talk = shows((server) => {
	const Form = form(server.saves(Message), (message, { save }) => [
		message.about.draw("About", ({ h, set, value }) => [value && `About ${value.area}`, Button(h, "Point to lunch").on("click", set(lunch))]),
		message.body("Message"),
		save("Send").class("rounded-full"),
	]);
	return (h) => Form(h, { about: null, clientId: "bea" });
});

forms.it("a message about a day does not point the next one there", [talk], function* ({ got, presses, types }) {
	yield* presses("Point to lunch");
	yield* types("Message", "Less salt?");
	yield* presses("Send");
	yield* types("Message", "See you on Monday");
	yield* presses("Send");

	expect(got()).toMatchObject([
		{ about: lunch, body: "Less salt?", clientId: "bea" },
		{ about: null, body: "See you on Monday", clientId: "bea" },
	]);
});
