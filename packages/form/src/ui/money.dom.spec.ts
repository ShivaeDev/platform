import { Schema } from "effect";
import { expect } from "vitest";
import { Month } from "@shivaedev/identity/month.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Cents } from "@shivaedev/money/cents.ts";
import { type Currency, money } from "@shivaedev/money/money.ts";
import { adasFee } from "#test/apps/adasFee.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const c = Cents.make;
const euros = money("EUR", { locale: "en" });
const Limited = Cents.check(Schema.isBetween({ maximum: 50_000, minimum: 500 }));
const Above = Cents.check(Schema.isGreaterThan(0));
const Fee = Schema.Struct({ fee: Limited, id: Schema.Number, tip: Schema.NullOr(Cents) });
const Quick = Schema.Struct({ amount: Cents, several: Schema.Array(Cents) });
const Bill = Schema.Struct({ lines: Schema.Array(Schema.Struct({ price: Cents, what: Schema.String })) });
const Fees = Schema.Struct({ members: Schema.Array(Schema.Struct({ fee: Limited, name: Schema.String })) });
const Goal = Schema.Struct({
	limit: Schema.NullOr(Cents),
	most: Schema.optional(Cents),
	quick: Schema.Array(Above).check(Schema.isMaxLength(3)),
});
const Saving = Schema.Struct({ change: Cents, fee: Above, until: Month });
const Limit = Schema.Struct({ limit: Cents, month: Month });
const Share = Schema.Struct({
	id: Schema.Number,
	part: Schema.Union([
		Schema.Struct({ amount: Cents, kind: Schema.Literal("fixed") }),
		Schema.Struct({ amount: Schema.Finite, kind: Schema.Literal("percent") }),
		Schema.Struct({ amount: Cents, kind: Schema.Literal("atMost") }),
	]),
});

forms.it(
	"each club writes its fee in its own currency, and an amount that is not asked for stays empty",
	[
		shows((server) => {
			const Form = form(server.saves(Fee), (fee, { save }, { currency }: { readonly currency: Currency }) => [
				fee.fee("Fee", money(currency, { locale: "pl" })),
				fee.tip("Tip", money(currency, { locale: "pl" })),
				save("Save"),
			]);
			return (h) => Form(h, { currency: "PLN", fee: c(1250), id: 1, tip: c(50) });
		}),
	],
	function* ({ got, presses, text, types, value }) {
		expect([value({ label: "Fee (zł)" }), value({ label: "Tip (zł, optional)" })]).toStrictEqual(["12.50", "0.50"]);
		yield* types("Fee (zł)", "501");
		yield* types("Tip (zł, optional)", "");
		yield* presses("Save");
		expect(text("form")).toContain("Enter 5.00 to 500.00");
		yield* types("Fee (zł)", "1,234");
		yield* presses("Save");
		expect(got()).toStrictEqual([]);
		yield* types("Fee (zł)", "€99,50");
		yield* presses("Save");
		expect(text("form")).toContain("Enter the amount in zł");
		expect(got()).toStrictEqual([]);
		yield* types("Fee (zł)", "99,5 zł");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ fee: 9950, id: 1, tip: null }]);
	},
);

forms.it(
	"amounts that she picks from a list are those amounts and not a hundred times as much",
	[
		shows((server) => {
			const Form = form(server.saves(Quick), (x, { save }) => [
				x.amount("Amount", [
					[c(1000), "Ten"],
					[c(2550), "More"],
				]),
				x.several("Several", [
					[c(100), "One"],
					[c(250), "Two and a half"],
				]),
				save("Save"),
			]);
			return (h) => Form(h, { several: [c(100)] });
		}),
	],
	function* ({ got, picks, presses }) {
		yield* picks("More");
		yield* picks("Two and a half");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ amount: 2550, several: [100, 250] }]);
	},
);

forms.it(
	"bob changes the fee that she is writing, and she reads his as an amount and takes it",
	[adasFee(8000, 9050)],
	function* ({ got, presses, text, turns, types }) {
		yield* types("Fee (€)", "85");
		yield* turns();
		expect(text()).toContain("Fee, theirs\n90.50");
		expect(text()).toContain("now 8500 theirs 9050");
		yield* presses("Take theirs");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ fee: 9050, id: 1, name: "Ada L." }]);
	},
);

forms.it("a fee that is below the limit already names the limit as an amount", [adasFee(100)], function* ({ presses, text }) {
	yield* presses("Save");
	expect(text()).toContain("Enter 5.00 to 500.00");
});

forms.it(
	"amounts in a list and ones that may be missing fill each other, stay on the device and go out to the cent",
	[
		shows((server) => {
			const Form = form(server.saves(Goal), (x, { h, save, set }) => [
				x.limit("Limit", euros, { sets: (limit) => ({ most: limit ?? undefined }) }),
				x.most("Most", euros),
				x.quick("Quick", euros, { hint: "One press each" }),
				Button(h, "Fill").on("click", set({ limit: c(705), quick: [c(100), c(250)] })),
				save("Save"),
			]);
			return (h) => Form(h);
		}),
	],
	function* ({ got, presses, reloads, text, types, value }) {
		expect(text()).toContain("Quick (€)");
		expect(text()).toContain("One press each");
		yield* presses("Fill");
		expect([value({ label: "Limit (€, optional)" }), value({ label: "Quick 2" })]).toStrictEqual(["7.05", "2.50"]);
		yield* types("Quick 3", "0");
		yield* presses("Save");
		expect(text()).toContain("Enter more than 0.00");
		yield* types("Quick 3", "$1,000.50");
		yield* presses("Save");
		expect(text()).toContain("Enter the amount in €");
		yield* types("Quick 3", "1,000.5");
		yield* types("Limit (€, optional)", "12,5");
		yield* reloads();
		expect([value({ label: "Most (€, optional)" }), value({ label: "Quick 3" })]).toStrictEqual(["12.50", "1,000.5"]);
		yield* presses("Save");
		expect(got()).toStrictEqual([{ limit: 1250, most: 1250, quick: [100, 250, 100_050] }]);
		yield* types("Limit (€, optional)", "");
		yield* presses("Save");
		expect(got()[1]).toStrictEqual({ limit: null, quick: [] });
	},
);

forms.it(
	"an amount goes along to another case that asks for money, and not to one that asks for a percentage",
	[
		shows((server) => {
			const Form = form(server.saves(Share), (x, { save }) => [
				x.part("Part", {
					atMost: ["At most", ({ amount }) => amount("Cap", euros)],
					fixed: ["Fixed", ({ amount }) => amount("Money", euros)],
					percent: ["Percent", ({ amount }) => amount("Per cent")],
				}),
				save("Save"),
			]);
			return (h) => Form(h, { id: 1, part: { amount: c(1250), kind: "fixed" } });
		}),
	],
	function* ({ got, picks, presses, value }) {
		yield* picks("At most");
		expect(value({ label: "Cap (€)" })).toBe("12.50");
		yield* picks("Percent");
		expect(value({ label: "Per cent" })).toBe("");
		yield* picks("Fixed");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ id: 1, part: { amount: 1250, kind: "fixed" } }]);
	},
);

forms.it(
	"she saves until a month that she picks, and takes back an amount, for which an iphone shows letters because its number keys have no minus",
	[
		shows((server) => {
			const Form = form(server.saves(Saving), (x, { save }) => [x.fee("Fee", euros), x.change("Change", euros), x.until("Until"), save("Save")]);
			return (h) => Form(h);
		}),
	],
	function* ({ got, keys, presses, text, types }) {
		expect(keys().slice(0, 2)).toStrictEqual(["decimal", ""]);
		yield* presses("Save");
		expect(text()).toContain("Required");
		yield* types("Fee (€)", "1");
		yield* types("Change (€)", "-20");
		yield* presses("Save");
		expect(text()).toContain("Pick a month");
		yield* types("Until", "2026-12");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ change: -2000, fee: 100, until: "2026-12" }]);
	},
);

forms.it(
	"the limit that she began to write for one month is not the one of the next",
	[
		shows((server) => {
			const Form = form(server.saves(Limit), (x, { save }) => [x.limit("Limit", euros), save("Save")]);
			return (h, turn) => Form(h, { limit: c(10_000), month: Month.make(turn === 0 ? "2026-11" : "2026-12") });
		}),
	],
	function* ({ got, presses, turns, types, value }) {
		yield* types("Limit (€)", "250");
		yield* turns();
		expect(value({ label: "Limit (€)" })).toBe("100.00");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ limit: 10_000, month: "2026-12" }]);
	},
);

forms.it(
	"the fees in a file come in to the cent, and the one in dollars is not taken for euros",
	[
		shows((server) => {
			const Form = form(server.saves(Fees), (x, { save }) => [
				x.members.fromFile("Your list", (member) => [member.name("Name"), member.fee("Fee", euros)]),
				save("Save"),
			]);
			return (h) => Form(h);
		}),
	],
	function* ({ chooses, got, presses, text }) {
		yield* chooses("Your list", "dollars.csv", "Name,Fee", "Ada,$12.50");
		expect(text()).toContain("1 of 1 line in dollars.csv needs a repair.");
		yield* chooses("Your list", "fees.csv", "Name,Fee", "Ada,€12.50", "Ben,8");
		yield* presses("Save");
		expect(got()).toStrictEqual([
			{
				members: [
					{ fee: 1250, name: "Ada" },
					{ fee: 800, name: "Ben" },
				],
			},
		]);
	},
);

forms.it(
	"the price in each line of a bill is an amount, and the line with dollars in it says that it wants euros",
	[
		shows((server) => {
			const Form = form(server.saves(Bill), (x, { save }) => [
				x.lines("Lines", "Line", (line) => [line.what("What"), line.price("Price", euros)]),
				save("Save"),
			]);
			return (h) => Form(h, { lines: [{ price: c(1250), what: "Oil" }] });
		}),
	],
	function* ({ got, presses, text, types, value }) {
		expect(value({ label: "Price (€)" })).toBe("12.50");
		yield* types("Price (€)", "$14");
		yield* presses("Save");
		expect(text()).toContain("Enter the amount in €");
		expect(got()).toStrictEqual([]);
		yield* types("Price (€)", "14.5");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ lines: [{ price: 1450, what: "Oil" }] }]);
	},
);
