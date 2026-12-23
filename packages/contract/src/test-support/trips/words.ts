import type { PlannedTrip } from "#test/trips/model.ts";

type Trip = typeof PlannedTrip.Type;

// Only a Date and a whole bigint give these words.
export function tripWords({ planned, ticket, title }: Trip) {
	return `${title} with ticket ${ticket}, planned at ${planned.toISOString()}`;
}

export function titles(trips: readonly Trip[]) {
	return trips.map(({ title }) => title).join(", ");
}
