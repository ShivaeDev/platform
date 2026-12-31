import { type Effect, Schema } from "effect";
import { createForm } from "#effectui/infer/formFor.ts";

// Marginalia's exercise, copied from its `training/schema.ts` to see how the form does on a real record.
const Name = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(80));
const ExerciseFields = {
	catalogSlug: Schema.NullOr(Schema.String),
	id: Schema.String.check(Schema.isUUID()),
	load: Schema.Literals(["external", "bodyweight"]),
	name: Name,
	perSide: Schema.Boolean,
	restSeconds: Schema.NullOr(Schema.Int.check(Schema.isBetween({ maximum: 600, minimum: 10 }, { unit: "seconds" }))),
	tracks: Schema.Literals(["weight_reps", "time"]),
};
export const NewExercise = Schema.Struct(ExerciseFields);
export const ExerciseChange = Schema.Struct({ ...ExerciseFields, version: Schema.Int });
export type Exercise = typeof ExerciseChange.Type;
export interface Saves<P extends Schema.Top> {
	readonly name: string;
	readonly payload: P;
	readonly run: (input: P["Type"]) => Effect.Effect<Exercise>;
}

export const newExercise = (create: Saves<typeof NewExercise>, id: () => string) =>
	createForm(create, {
		given: () => ({ catalogSlug: null, id: id() }),
		start: { load: "external", tracks: "weight_reps" },
		view: (ui, exercise) =>
			ui.form(
				exercise.$,
				exercise.name("Name"),
				exercise.tracks("Counts", { time: "Time", weight_reps: "Weight and reps" }),
				exercise.load("Load", { bodyweight: "Bodyweight", external: "Weights" }),
				exercise.perSide("Per side"),
				exercise.restSeconds("Rest (seconds)"),
				ui.save(exercise.$, "Save exercise", "Saving…"),
			),
	});
