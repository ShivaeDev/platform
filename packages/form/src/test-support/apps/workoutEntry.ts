import { Cause, Schema } from "effect";
import { liveChoices } from "#test/apps/liveChoices.ts";
import { ClientId, Id } from "#test/apps/studio.ts";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";
import { from } from "#ui/from.ts";

export const Entry = Schema.Struct({
	exercise: Schema.NullOr(Schema.String),
	id: Id,
	muscle: Schema.NullOr(Schema.Literals(["legs", "back"])),
	title: Schema.String,
});
export type Entry = typeof Entry.Type;
export const SQUATS: Entry = { exercise: "Squat", id: "1", muscle: "legs", title: "A" };
export const offline = Cause.die("offline");

// The exercises come from the server once the muscle is known.
export function workoutEntry(given?: Entry, follows?: string) {
	const live = liveChoices();
	const page = shows((server) => {
		const Form = form(server.saves(Entry), (each, { save }) => [
			each.title("Title"),
			each.muscle("Muscle", { null: "Any" }),
			each.exercise(
				"Exercise",
				from(each.muscle.value && live.of(each.muscle.value), (all) => all.map((name) => [name, name])),
				{ follows },
			),
			save(),
		]);
		return (h) => Form(h, given);
	});
	return { live, page };
}
export function savesItself(given: Entry) {
	const live = liveChoices();
	const page = shows((server) => {
		const Form = form(server.saves(Entry), (each, { autosave, rest }) => [
			rest({
				exercise: each.exercise(
					"Exercise",
					from(each.muscle.value && live.of(each.muscle.value), (all) => all.map((name) => [name, name])),
				),
			}),
			autosave(),
		]);
		return (h) => Form(h, given);
	});
	return { live, page };
}

const Visit = Schema.Struct({ client: ClientId, id: Id, note: Schema.String });
// Here somebody has to be picked, or the server refuses it.
export function visitOf() {
	const live = liveChoices();
	const page = shows((server) => {
		const Form = form(server.saves(Visit), (each, { save }) => [
			each.client(
				"Client",
				from(live.of("clients"), (all) => all.map((name) => [ClientId.make(name), name])),
			),
			each.note("Note"),
			save(),
		]);
		return (h) => Form(h);
	});
	return { live, page };
}
