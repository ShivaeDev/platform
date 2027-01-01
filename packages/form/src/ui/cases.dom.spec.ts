import { Effect, Redacted, Schema } from "effect";
import { expect } from "vitest";
import { Plate, plateForm, Serving } from "#test/apps/plate.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const loggedAt = new Date(0);

forms.it(
	"one choice on a plate decides which fields she is asked, and only those are sent",
	[
		shows((server) => {
			const Form = plateForm(server.saves(Plate));
			return (h) => Form(h, { loggedAt });
		}),
	],
	function* ({ got, picks, presses, said, types }) {
		yield* picks("Weight");
		yield* types("Weight (g)", "many");
		yield* picks("Share");
		yield* picks("Half");
		yield* presses("Log plate");
		expect(said()).toBe("Not saved. Day: Pick a day.");

		yield* types("Day", "2026-12-31");
		yield* types("Note (optional)", "Good");
		yield* presses("Log plate");

		expect(got()).toMatchObject([{ day: "2026-12-31", loggedAt, note: "Good", serving: { kind: "share", share: 0.5 } }]);
	},
);

forms.it(
	"a form that starts with a case chosen asks for what the page doesn't know",
	[
		shows((server) => {
			const Form = plateForm(server.saves(Plate));
			return (h) => Form(h, { day: "2026-12-31", loggedAt, serving: { kind: "grams" } });
		}),
	],
	function* ({ got, presses, said, types }) {
		yield* presses("Log plate");
		expect(said()).toContain("Not saved. Weight");

		yield* types("Weight (g)", "400");
		yield* presses("Log plate");

		expect(got()).toMatchObject([{ serving: { grams: 400, kind: "grams" } }]);
	},
);

const Lunch = Schema.Struct({ also: Schema.NullOr(Schema.String), serving: Schema.NullOr(Serving) });

forms.it(
	"what she typed into a field that has left the screen is not sent, and the choice of nothing is an answer that she has to give",
	[
		shows((server) => {
			const Form = form(server.saves(Lunch), (lunch, { save }) => [
				lunch.serving("How much?", {
					grams: ["Weight", ({ grams }) => grams("Weight")],
					null: "As served",
					portions: ["Portions", ({ portions }) => portions("Portions")],
					share: ["Share", ({ share }) => share("Share", { 0.5: "Half", 0.25: "A quarter", 1: "All" })],
				}),
				lunch.serving.value?.kind === "grams" && lunch.also("Also"),
				save("Save"),
			]);
			return (h) => Form(h, { also: "salt" });
		}),
	],
	function* ({ got, picks, presses, said, types }) {
		yield* presses("Save");
		expect(said()).toBe("Not saved. How much?: Pick one.");

		yield* picks("Weight");
		yield* types("Weight (g)", "300");
		yield* types("Also (optional)", "pepper");
		yield* picks("As served");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ also: "salt", serving: null }]);
	},
);

const Hook = Schema.Struct({
	auth: Schema.Union([
		Schema.Struct({ kind: Schema.Literal("password"), value: Schema.Redacted(Schema.String) }),
		Schema.Struct({ kind: Schema.Literal("user"), value: Schema.String }),
	]),
	drink: Schema.Union([
		Schema.Struct({ kind: Schema.Literal("water"), ml: Schema.Int.pipe(Schema.withConstructorDefault(Effect.succeed(250))) }),
		Schema.Struct({ kind: Schema.Literal("espresso"), ml: Schema.Int.pipe(Schema.withConstructorDefault(Effect.succeed(40))) }),
	]),
	question: Schema.Union([
		Schema.Struct({ answer: Schema.String, kind: Schema.Literal("one") }),
		Schema.Struct({ answer: Schema.Array(Schema.String), kind: Schema.Literal("several") }),
	]),
});

forms.it(
	"two cases that share a field's name share nothing else: neither its usual value, nor its kind, nor a secret",
	[
		shows((server) => {
			const Form = form(server.saves(Hook), (hook, { save }) => [
				hook.auth("Sign in with", {
					password: ["Password", ({ value }) => value("Secret", { autocomplete: "off" })],
					user: ["User", ({ value }) => value("User name")],
				}),
				hook.drink("Drink", { espresso: ["Espresso", ({ ml }) => ml("Amount")], water: ["Water", ({ ml }) => ml("Amount")] }),
				hook.question("Ask for", { one: ["One", ({ answer }) => answer("Answer")], several: ["Several", ({ answer }) => answer("Answers")] }),
				save("Save"),
			]);
			return (h) => Form(h);
		}),
	],
	function* ({ got, picks, presses, types, value }) {
		yield* picks("Water");
		expect(value({ label: "Amount" })).toBe("250");
		yield* picks("Password");
		yield* types("Secret", "hunter2");
		yield* picks("User");
		expect(value({ label: "User name (optional)" })).toBe("");
		yield* picks("One");
		yield* types("Answer (optional)", "Yes");
		yield* picks("Several");
		expect(value({ label: "Answers 1" })).toBe("");

		yield* presses("Save");

		expect(got()).toStrictEqual([
			{ auth: { kind: "user", value: "" }, drink: { kind: "water", ml: 250 }, question: { answer: [], kind: "several" } },
		]);
		expect(got().some(Redacted.isRedacted)).toBe(false);
	},
);

const Price = Schema.Union([
	Schema.Struct({ kind: Schema.Literal("fixed"), n: Schema.Int.pipe(Schema.brand("N")), unit: Schema.Literal("eur") }),
	Schema.Struct({ kind: Schema.Literal("free"), unit: Schema.Literal("none"), why: Schema.String.pipe(Schema.brand("Why")) }),
]);
const Deal = Schema.Struct({
	box: Schema.Struct({ rule: Schema.NullOr(Schema.TaggedUnion({ None: {}, One: { price: Price } })) }),
});

forms.it(
	"a choice inside a choice inside a group is saved as what she picked, each time she picks again",
	[
		shows((server) => {
			const Form = form(server.saves(Deal), (deal, { save }) => [
				deal.box.rule("Rule", {
					None: ["None", () => null],
					null: "Any",
					One: ["One", ({ price }) => price("Price", { fixed: ["Fixed", ({ n }) => n("Euro")], free: ["Free", ({ why }) => why("Why")] })],
				}),
				save("Save"),
			]);
			return (h) => Form(h);
		}),
	],
	function* ({ got, picks, presses, types }) {
		yield* picks("One");
		yield* picks("Fixed");
		yield* types("Euro", "7");
		yield* presses("Save");
		yield* picks("One");
		yield* picks("Free");
		yield* types("Why (optional)", "Birthday");
		yield* presses("Save");
		yield* picks("Any");
		yield* presses("Save");

		expect(got()).toStrictEqual([
			{ box: { rule: { _tag: "One", price: { kind: "fixed", n: 7, unit: "eur" } } } },
			{ box: { rule: { _tag: "One", price: { kind: "free", unit: "none", why: "Birthday" } } } },
			{ box: { rule: null } },
		]);
	},
);

forms.it(
	"the weight she types while somebody else changes the kind of the row is what she saves once she has kept it",
	[
		shows((server) => {
			const Form = form(server.saves(Schema.Struct({ id: Schema.Number, serving: Serving })), (plate, { save }) => [
				plate.serving("By", {
					grams: ["Weight", ({ grams }) => grams("Weight")],
					portions: ["Portions", ({ portions }) => portions("Portions")],
					share: ["Share", ({ share }) => share("Share", { 0.5: "Half", 0.25: "A quarter", 1: "All" })],
				}),
				save("Save"),
			]);
			return (h, turn) => Form(h, { id: 1, serving: turn === 0 ? { grams: 1, kind: "grams" } : { kind: "share", share: 0.5 } });
		}),
	],
	function* ({ got, presses, turns, types }) {
		yield* types("Weight (g)", "300");

		yield* turns();
		yield* presses("Keep mine");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ id: 1, serving: { grams: 300, kind: "grams" } }]);
	},
);
