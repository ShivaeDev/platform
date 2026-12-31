import { Effect, Schema } from "effect";
import type { Saves } from "#effectui/form/exercises.ts";
import { form } from "#effectui/form/form.ts";

// Marginalia's `water/model.ts`. Two things differ: a new bottle's id has a default, and a check over two fields names the one it is about.
const AmountMl = Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: 1 }, { unit: "mL" }));
const GoalMl = Schema.Int.check(Schema.isBetween({ maximum: 10_000, minimum: 500 }, { unit: "mL" }));
const QuickAmountsMl = Schema.Array(AmountMl).check(Schema.isMinLength(1, { message: "Keep at least one amount" }), Schema.isMaxLength(5));
export const Settings = Schema.Struct({ goalMaxMl: GoalMl, goalMl: GoalMl, quickAmountsMl: QuickAmountsMl }).check(
	Schema.makeFilter(({ goalMaxMl, goalMl }) => goalMl <= goalMaxMl || { issue: "Must be at least the lower number", path: ["goalMaxMl"] }),
);
const CapacityMl = Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: 50 }, { unit: "mL" }));
const ServingMl = Schema.Int.check(Schema.isBetween({ maximum: 5000, minimum: 10 }, { unit: "mL" }));
const BottleFields = {
	capacityMl: CapacityMl,
	id: Schema.String.check(Schema.isUUID()).pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
	name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(40)),
	servingMl: ServingMl.pipe(Schema.withConstructorDefault(Effect.succeed(250))),
};
const servingFits = Schema.makeFilter(
	({ capacityMl, servingMl }: { readonly capacityMl: number; readonly servingMl: number }) =>
		servingMl <= capacityMl || "A serving cannot be more than the bottle holds",
);
export const NewBottle = Schema.Struct(BottleFields).check(servingFits);
export const Bottle = Schema.Struct({
	...BottleFields,
	deleted: Schema.Boolean,
	openedAt: Schema.NullOr(Schema.Date),
	remainingMl: Schema.NullOr(Schema.Int),
	version: Schema.Int,
});
type BottleRow = typeof Bottle.Type;
export interface Water {
	readonly addBottle: Saves<typeof NewBottle, BottleRow>;
	readonly changeBottle: Saves<typeof Bottle, BottleRow>;
	readonly configure: Saves<typeof Settings, typeof Settings.Type>;
}

export const goalForm = (water: Water) =>
	form(water.configure, (goal, { row, save }) => [
		row(goal.goalMl("Water from"), goal.goalMaxMl("Water to")),
		goal.quickAmountsMl("Quick amounts"),
		save("Save"),
	]);

// A new bottle and a changed one are one form on one command. A smaller size keeps an open bottle open with at most its new size left.
const SaveBottle = Schema.Struct({ ...NewBottle.fields, before: Schema.NullOr(Bottle) }).check(servingFits);
const saveBottle = (water: Water) => ({
	name: "water.saveBottle",
	payload: SaveBottle,
	run: ({ before, ...typed }: typeof SaveBottle.Type) =>
		before === null
			? water.addBottle.run(typed)
			: water.changeBottle.run({
					...before,
					...typed,
					remainingMl: before.remainingMl === null ? null : Math.min(before.remainingMl, typed.capacityMl),
				}),
});

export const bottleForm = (water: Water) =>
	form(saveBottle(water), (bottle, { row, save }) => [
		bottle.name("Name", { placeholder: "Teapot" }),
		row(bottle.capacityMl("Holds"), bottle.servingMl("Serving")),
		save("Save bottle"),
	]);
