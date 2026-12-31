import { Effect, Schema } from "effect";
import { form } from "#effectui/form/form.ts";

// Marginalia's exercise, copied from its `training/schema.ts` to see how the form does on a real record.
const Name = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(80));
const ExerciseFields = {
	catalogSlug: Schema.NullOr(Schema.String).pipe(Schema.withConstructorDefault(Effect.succeed(null))),
	id: Schema.String.check(Schema.isUUID()).pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
	load: Schema.Literals(["external", "bodyweight"]).pipe(Schema.withConstructorDefault(Effect.succeed("external" as const))),
	name: Name,
	perSide: Schema.Boolean,
	restSeconds: Schema.NullOr(Schema.Int.check(Schema.isBetween({ maximum: 600, minimum: 10 }, { unit: "seconds" }))),
	tracks: Schema.Literals(["weight_reps", "time"]).pipe(Schema.withConstructorDefault(Effect.succeed("weight_reps" as const))),
};
export const NewExercise = Schema.Struct(ExerciseFields);
export const ExerciseChange = Schema.Struct({ ...ExerciseFields, version: Schema.Int });
export type Exercise = typeof ExerciseChange.Type;
export interface Saves<P extends Schema.Top, A = Exercise> {
	readonly name: string;
	readonly payload: P;
	readonly run: (input: P["Type"]) => Effect.Effect<A>;
}

export const newExercise = (create: Saves<typeof NewExercise>) =>
	form(create, (exercise, { save }) => [
		exercise.name("Name"),
		exercise.tracks("Counts", { time: "Time", weight_reps: "Weight and reps" }),
		exercise.load("Load", { bodyweight: "Bodyweight", external: "Weights" }),
		exercise.perSide("Per side"),
		exercise.restSeconds("Rest"),
		save("Save exercise"),
	]);
