import { Schema } from "effect";
import { liveChoices } from "#test/apps/liveChoices.ts";
import { Id } from "#test/apps/studio.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";
import { from } from "#ui/from.ts";
import { viewOf } from "#ui/viewOf.ts";

const OneSet = Schema.Struct({ exercise: Schema.NullOr(Schema.String), id: Id, muscle: Schema.NullOr(Schema.Literals(["legs", "back"])) });
const Workout = Schema.Struct({ id: Id, sets: Schema.Array(OneSet) });
type Workout = typeof Workout.Type;
export const SQUATS: Workout = { id: "w", sets: [{ exercise: "Squat", id: "a", muscle: "legs" }] };
export const AFTER_EMPTY: Workout = { ...SQUATS, sets: [{ exercise: null, id: "b", muscle: null }, ...SQUATS.sets] };

// The page hands the form what the server holds, which after a reload is what was saved last.
export function setsEntry(given: Workout, savesItself = false) {
	const live = liveChoices();
	const setFields = viewOf(OneSet, (set) => [
		set.muscle("Muscle", { null: "Any" }),
		set.exercise(
			"Exercise",
			from(set.muscle.value && live.of(set.muscle.value), (all) => all.map((name) => [name, name])),
		),
	]);
	const page = shows((server) => {
		const command = server.saves(Workout);
		const Form = savesItself
			? form(command, (each, { autosave }) => [each.sets("Sets", "Set", setFields), autosave()])
			: form(command, (each, { save }) => [each.sets("Sets", "Set", setFields), save()]);
		return (h) => Form(h, Schema.decodeUnknownSync(Workout)(server.got.at(-1) ?? given));
	});
	return { live, page };
}
