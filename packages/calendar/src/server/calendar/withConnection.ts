import { Effect, Option } from "effect";
import { type CalendarConnection, CalendarConnections } from "#server/CalendarConnections.ts";
import { CalendarAccessLost, CalendarNotConnected } from "#server/failures.ts";

export const withConnection = Effect.fnUntraced(function* <A, E, R>(owner: string, use: (connection: CalendarConnection) => Effect.Effect<A, E, R>) {
	const connections = yield* CalendarConnections;
	const found = yield* connections.find(owner);
	if (Option.isNone(found)) {
		return yield* new CalendarNotConnected();
	}
	if (found.value.accessLostAt !== null) {
		return yield* new CalendarAccessLost();
	}
	return yield* use(found.value).pipe(
		Effect.tapError((error) => (error instanceof CalendarAccessLost ? connections.loseAccess(owner) : Effect.void)),
	);
});
