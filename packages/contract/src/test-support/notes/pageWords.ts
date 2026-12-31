import { type ClientActivityState, isClientSettled } from "#clientActivity.ts";
import type { QueryUpdate } from "#queryUpdate.ts";
import { sentence } from "#test/notes/screen.ts";
import type { PlannedTrip } from "#test/trips/model.ts";

type Trip = typeof PlannedTrip.Type;

// Only a Date and a whole bigint give these words.
export function tripWords({ planned, ticket, title }: Trip) {
	return `${title} with ticket ${ticket}, planned at ${planned.toISOString()}`;
}

export function titles(trips: readonly Trip[]) {
	return trips.map(({ title }) => title).join(", ");
}

function updateWords(update: QueryUpdate) {
	switch (update._tag) {
		case "Result":
			return String(update.value);
		case "QueryReadDenied":
			return sentence(update);
		case "Synced":
			return `confirmed ${update.ids.join(", ")}`;
		default:
			return update._tag;
	}
}

export function waitsFor(state: ClientActivityState) {
	if (state.connectionStatus === "waiting-for-connection") {
		return "a connection";
	}
	if (state.unreflectedCommands > 0) {
		return `${state.unreflectedCommands} not yet on the screen`;
	}
	if (state.catchUps > 0) {
		return "the end of a catch-up";
	}
	return isClientSettled(state) ? "nothing" : "an answer";
}

// The server's note that it will confirm commands on this subscription is no news to a person.
export function news(updates: readonly QueryUpdate[]) {
	return updates.filter(({ _tag }) => _tag !== "Syncing").map(updateWords);
}
