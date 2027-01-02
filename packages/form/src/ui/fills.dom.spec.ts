import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { expect } from "vitest";
import { Button } from "@shivaedev/kit/Button.ts";
import { forms, onPhone, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const kinds = { eat: "Food", ideas: "Ideas", shop: "Shopping" };
const List = Schema.Struct({ kind: Schema.Literals(["eat", "ideas", "shop"]), name: Schema.NonEmptyString, spaceId: Schema.String });

forms.it(
	"the name of a list follows its kind until she writes her own",
	[
		shows((server) => {
			const Form = form(server.saves(List), (list, { save }) => [
				list.kind("What is it for?", kinds, {
					sets: (kind) => (list.name.value === undefined || Object.values(kinds).includes(list.name.value) ? { name: kinds[kind] } : {}),
				}),
				list.name("List name"),
				save("Create list"),
			]);
			return (h) => Form(h, { spaceId: "s" });
		}),
	],
	function* ({ got, picks, presses, types, value }) {
		yield* picks("Food");
		expect(value({ label: "List name" })).toBe("Food");
		yield* picks("Ideas");
		expect(value({ label: "List name" })).toBe("Ideas");

		yield* types("List name", "Summer");
		yield* picks("Shopping");
		yield* presses("Create list");

		expect(got()).toStrictEqual([{ kind: "shop", name: "Summer", spaceId: "s" }]);
	},
);

const Portion = Schema.Struct({
	kcal: Schema.NullOr(Schema.Int),
	most: Schema.Int,
	quantity: Schema.Union([
		Schema.Struct({ amount: Schema.NullOr(Schema.Int), kind: Schema.Literal("about"), most: Schema.NullOr(Schema.Int) }),
		Schema.Struct({ amount: Schema.Int, kind: Schema.Literal("exact") }),
	]),
});

forms.it(
	"a field inside a choice fills its neighbour there and not one of the same name outside, and emptying it empties that one again",
	[
		shows((server) => {
			const Form = form(server.saves(Portion), (portion, { save }) => [
				portion.quantity("How sure?", {
					about: [
						"About",
						({ amount, most }) => [amount("Grams", { sets: (grams) => ({ most: grams === null ? null : grams * 2 }) }), most("At most")],
					],
					exact: ["Exact", ({ amount }) => amount("Grams")],
				}),
				save("Save"),
			]);
			return (h) => Form(h, { kcal: null, most: 1 });
		}),
	],
	function* ({ got, picks, presses, types }) {
		yield* picks("About");
		yield* types("Grams (optional)", "100");
		yield* presses("Save");
		yield* picks("About");
		yield* types("Grams (optional)", "100");
		yield* types("Grams (optional)", "");
		yield* presses("Save");

		expect(got()).toStrictEqual([
			{ kcal: null, most: 1, quantity: { amount: 100, kind: "about", most: 200 } },
			{ kcal: null, most: 1, quantity: { amount: null, kind: "about", most: null } },
		]);
	},
);

const Trip = Schema.Struct({
	id: Schema.Number,
	note: Schema.String,
	photo: Schema.NullOr(Schema.String),
	place: Schema.Struct({ name: Schema.String, pin: Schema.optionalKey(Schema.String) }),
});

// A picker of the app's own, which tells two things at once.
const Picker = Html.component({
	events: UiSchema.TaggedEnum({ Noted: {}, Picked: {} }),
	message: Schema.Literal("press"),
	model: Schema.Null,
	name: "Picker",
}).make({
	init: () => null,
	update: ($) => $.emit({ _tag: "Picked" }).emit({ _tag: "Noted" }),
	view: (h) => h.button.attr("type", "button").on("click", "press").children("Pick a photo"),
});

const trip = shows((server) => {
	const Form = form(server.saves(Trip), (at, { h, save, set }) => [
		at.place.name("Place"),
		Button(h, "The gym").on("click", set({ place: { name: "Gym" } })),
		at.note("Note"),
		at.photo.value === null
			? Picker(h, { onEmit: { Noted: () => set({ note: "With a photo" }), Picked: () => set({ photo: "photo-1" }) } })
			: h.p("The one you chose"),
		save("Save"),
	]);
	return (h) => Form(h, { id: 1, note: "", photo: null, place: { name: "Home", pin: "52.5,13.4" } });
});

forms.it(
	"a place she picks does not keep the map pin of the old one, and a picker of the app fills all it tells",
	[trip],
	function* ({ got, presses }) {
		yield* presses("The gym");
		yield* presses("Pick a photo");
		yield* presses("Save");

		expect(got()).toStrictEqual([{ id: 1, note: "With a photo", photo: "photo-1", place: { name: "Gym" } }]);
	},
);

forms.it("a photo she chose before a reload is still there", [trip], function* ({ got, presses, reloads, text }) {
	yield* presses("Pick a photo");

	yield* reloads();
	expect(text()).toContain("The one you chose");
	yield* presses("Save");

	expect(got()).toMatchObject([{ photo: "photo-1" }]);
});

const Talk = Schema.Struct({ body: Schema.NonEmptyString.check(Schema.isMaxLength(500)), placeId: Schema.NullOr(Schema.String) });
const talk = shows((server) => {
	const Form = form(server.saves(Talk), (message, { save }) => [message.body("Message", { enter: "saves" }), save("Send")]);
	return (h) => Form(h, { placeId: null });
});

forms.it("Enter sends a message at a computer", [talk], function* ({ got, pressesKeyIn, types }) {
	yield* types("Message", "Hello");
	yield* pressesKeyIn("Message", "Enter");
	expect(got()).toStrictEqual([{ body: "Hello", placeId: null }]);
});

const Shout = Schema.Struct({ words: Schema.NonEmptyString.check(Schema.isMaxLength(90)) });
const shout = shows((server) => {
	const Form = form(server.saves(Shout), (fields, { save }) => [fields.words("Shout", { enter: "saves" }), save("Send")]);
	return (h) => Form(h, {});
});

forms.it("a short message can have lines too", [onPhone, shout], function* ({ got, presses, types }) {
	yield* types("Shout", "Hello\nAda");
	yield* presses("Send");
	expect(got()).toStrictEqual([{ words: "Hello\nAda" }]);
});

forms.it("Enter of a phone's keyboard, which has no Shift, starts a new line", [onPhone, talk], function* ({ got, pressesKeyIn, types }) {
	yield* types("Message", "Hello");
	yield* pressesKeyIn("Message", "Enter");
	expect(got()).toStrictEqual([]);
});

forms.it(
	"a picker of the app fills the field that it is drawn for",
	[
		shows((server) => {
			const Form = form(server.saves(Talk), (message, { save }) => [
				message.body("Message"),
				message.placeId.draw("Place", ({ h, set, value }) =>
					h.div(Picker(h, { onEmit: { Noted: () => set((now) => now), Picked: () => set("lake") } }), value),
				),
				save("Send"),
			]);
			return (h) => Form(h);
		}),
	],
	function* ({ got, group, presses, types }) {
		yield* types("Message", "Here");
		yield* presses("Pick a photo");
		expect(group("Place (optional)")).toBe("valid: ");
		yield* presses("Send");
		expect(got()).toStrictEqual([{ body: "Here", placeId: "lake" }]);
	},
);
