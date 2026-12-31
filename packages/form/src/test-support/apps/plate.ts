import { Effect, Schema } from "effect";
import type { Saves } from "#test/apps/exercise.ts";
import { form } from "#ui/form.ts";

// Marginalia's plate from a pot.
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

export function plateForm(eat: Saves<typeof Plate, typeof Plate.Type>) {
	return form(eat, (plate, { save }) => [
		plate.serving("Measure by", {
			grams: ["Weight", ({ grams }) => grams("Weight")],
			portions: ["Portions", ({ portions }) => portions("Portions")],
			share: ["Share", ({ share }) => share("Share", { 0.5: "Half", 0.25: "A quarter", 1: "All" })],
		}),
		plate.day("Day"),
		plate.note("Note"),
		save("Log plate"),
	]);
}
