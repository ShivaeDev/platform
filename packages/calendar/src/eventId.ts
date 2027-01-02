import { Effect, Schema } from "effect";

// A calendar replaces the event that has the same id, and every table that counts its rows has a 7.
export const EventId = Schema.String.check(Schema.isPattern(/\D/u, { expected: "an id that says what it counts, such as booking-7 in place of 7" }));

const check = Schema.decodeEffect(
	Schema.Array(EventId).check(
		Schema.isUnique({ expected: "an id of its own for every event, such as course-7-2027-01-05 for one date of a course" }),
	),
);

// The failure of a schema on a route is taken for a wrong request, and nobody would hear of it.
export function requireIds(events: readonly { readonly id: string }[]) {
	return check(events.map(({ id }) => id)).pipe(
		Effect.mapError(({ message }) => new Error(message)),
		Effect.orDie,
	);
}
