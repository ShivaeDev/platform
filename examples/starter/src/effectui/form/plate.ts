import { Effect, Schema } from "effect";
import type { Saves } from "#effectui/form/exercises.ts";
import { form } from "#effectui/form/form.ts";

// Marginalia's plate from a pot, copied from its `pots/model.ts`.
export const Serving = Schema.Union([
	Schema.Struct({ grams: Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: 1 }, { unit: "g" })), kind: Schema.Literal("grams") }),
	Schema.Struct({ kind: Schema.Literal("portions"), portions: Schema.Finite.check(Schema.isGreaterThan(0)) }),
	Schema.Struct({ kind: Schema.Literal("share"), share: Schema.Literals([1, 0.5, 0.25]) }),
]);
export const Plate = Schema.Struct({
	day: Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u)).annotate({ format: "date", message: "Pick a day" }),
	id: Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
	loggedAt: Schema.DateFromString,
	note: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(1000))),
	serving: Serving,
});

export const plateForm = (eat: Saves<typeof Plate, typeof Plate.Type>) =>
	form(eat, (plate, { h, save }) => [
		plate.serving("Measure by", {
			grams: ["Weight", ({ grams }) => grams("Weight")],
			portions: ["Portions", ({ portions }) => portions("Portions")],
			share: ["Share", ({ share }) => share("Share", { 0.25: "A quarter", 0.5: "Half", 1: "All" })],
		}),
		plate.day("Day"),
		plate.note((note) => note.input(h.textarea.attr("aria-label", "Note"))),
		save("Log plate"),
	]);
