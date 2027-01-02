import { Effect, Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { forms } from "#ui/forms.ts";
import { from } from "#ui/from.ts";
import { picks } from "#ui/picks.ts";

export const Id = Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID())));
export const ClientId = Schema.String.pipe(Schema.brand("ClientId"));
export const ExerciseId = Schema.String.pipe(Schema.brand("ExerciseId"));

// What a contract's query is to a page: an atom for each payload.
function asks<A>(answer: A) {
	return trusted<Atom.Atom<AsyncResult.AsyncResult<A, never>>>(Atom.make(Effect.succeed(answer)));
}
const EXERCISES = [
	{ id: "squat", muscle: "legs", name: "Squat" },
	{ id: "lunge", muscle: "legs", name: "Lunge" },
	{ id: "row", muscle: "back", name: "Row" },
].map((each) => ({ ...each, id: ExerciseId.make(each.id) }));
export const clients = asks([
	{ id: ClientId.make("ada"), name: "Ada" },
	{ id: ClientId.make("bea"), name: "Bea" },
]);
export const exercisesOf = Atom.family((muscle: string) => asks(EXERCISES.filter((each) => each.muscle === muscle)));

export const Client = Schema.Struct({
	email: Schema.NullOr(Schema.String),
	id: Id,
	kind: Schema.Literals(["person", "bigCompany"]),
	name: Schema.Trim.check(Schema.isNonEmpty(), Schema.isMaxLength(40)),
	notes: Schema.String.annotateKey({ description: "Only you see this", title: "Your notes" }),
	slug: Schema.String,
	wantsMail: Schema.Boolean,
});

export const Workout = Schema.Struct({
	clientId: ClientId,
	id: Id,
	sets: Schema.Array(
		Schema.Struct({
			exerciseId: Schema.NullOr(ExerciseId),
			id: Id,
			muscle: Schema.NullOr(Schema.Literals(["legs", "back"])),
			restSeconds: Schema.Int,
		}),
	),
	title: Schema.String,
});

export const { form: studioForm } = forms(picks(ClientId, () => from(clients, (all) => all.map(({ id, name }) => [id, name]))));
