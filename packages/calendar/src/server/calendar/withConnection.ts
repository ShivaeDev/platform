import { Clock, Effect, Option } from "effect";
import { CalendarAccessLost, CalendarNotConnected } from "#failures.ts";
import { type CalendarConnection, CalendarConnections } from "#server/CalendarConnections.ts";

const loseAccess = Effect.fnUntraced(function* (owner: string) {
	const accessLostAt = new Date(yield* Clock.currentTimeMillis);
	yield* (yield* CalendarConnections).updateVoid({ accessLostAt, owner }, { columns: ["accessLostAt"] });
});

export const withConnection = Effect.fnUntraced(function* <A, E, R>(owner: string, use: (connection: CalendarConnection) => Effect.Effect<A, E, R>) {
	const found = yield* (yield* CalendarConnections).findOne({ where: { owner } });
	if (Option.isNone(found)) {
		return yield* new CalendarNotConnected();
	}
	if (found.value.accessLostAt !== null) {
		return yield* new CalendarAccessLost();
	}
	return yield* use(found.value).pipe(Effect.tapError((error) => (error instanceof CalendarAccessLost ? loseAccess(owner) : Effect.void)));
});
