import { Effect, Schema } from "effect";
import type { ContractQuery } from "@shivaedev/contract/Bound.ts";
import { ClientId, ExerciseId, exercisesOf, Id, clients as theClients } from "#test/apps/studio.ts";

export function saves<F extends Schema.Struct.Fields>(fields: F) {
	return { name: "save", payload: Schema.Struct(fields), run: () => Effect.void };
}

// What `api` of a page holds for a studio, as far as the compiler sees it.
export const api = {
	clients: {
		list: { query: (): ContractQuery<readonly { readonly id: typeof ClientId.Type; readonly name: string }[], never> => theClients },
		save: saves({
			address: Schema.Struct({ city: Schema.String, street: Schema.String }),
			email: Schema.NullOr(Schema.String),
			id: Id,
			kind: Schema.Literals(["person", "company"]),
			name: Schema.String.check(Schema.isNonEmpty()),
			notes: Schema.String,
			slug: Schema.String.check(Schema.isNonEmpty()),
		}),
	},
	exercises: {
		of: {
			query: ({
				muscle,
			}: {
				readonly muscle: string;
			}): ContractQuery<readonly { readonly id: typeof ExerciseId.Type; readonly name: string }[], never> => exercisesOf(muscle),
		},
	},
	sessions: {
		save: saves({
			clientId: ClientId,
			day: Schema.NullOr(Schema.Literals(["monday", "friday"])),
			durationMinutes: Schema.Int,
			id: Id,
			referredBy: Schema.NullOr(ClientId),
		}),
	},
	workouts: {
		save: saves({
			exercises: Schema.Array(Schema.Struct({ exerciseId: ExerciseId, id: Id, muscle: Schema.Literals(["legs", "back"]) })),
			id: Id,
			name: Schema.String.check(Schema.isNonEmpty()),
		}),
	},
};
