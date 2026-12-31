import { Effect, Schema } from "effect";
import { form } from "#ui/form.ts";

// Marginalia's exercise, a real record with every kind of default.
const Name = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(80));
const ExerciseFields = {
	catalogSlug: Schema.NullOr(Schema.String).pipe(Schema.withConstructorDefault(Effect.succeed(null))),
	id: Schema.String.check(Schema.isUUID()).pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
	load: Schema.Literals(["external", "bodyweight"]).pipe(Schema.withConstructorDefault(Effect.succeed("external" as const))),
	name: Name,
	perSide: Schema.Boolean,
	restSeconds: Schema.NullOr(Schema.Int.check(Schema.isBetween({ maximum: 600, minimum: 10 }, { unit: "seconds" }))),
	tracks: Schema.Literals(["weightReps", "time"]).pipe(Schema.withConstructorDefault(Effect.succeed("weightReps" as const))),
};
export const NewExercise = Schema.Struct(ExerciseFields);
export const ExerciseChange = Schema.Struct({ ...ExerciseFields, version: Schema.Int });
export type Exercise = typeof ExerciseChange.Type;
export interface Saves<P extends Schema.Top, A = Exercise> {
	readonly name: string;
	readonly payload: P;
	readonly run: (input: P["Type"]) => Effect.Effect<A, unknown>;
}

export function newExercise(create: Saves<typeof NewExercise>) {
	return form(create, (exercise, { save }) => [
		exercise.name("Name"),
		exercise.tracks("Counts", { time: "Time", weightReps: "Weight and reps" }),
		exercise.load("Load", { bodyweight: "Bodyweight", external: "Weights" }),
		exercise.perSide("Per side"),
		exercise.restSeconds("Rest"),
		save("Save exercise"),
	]);
}
