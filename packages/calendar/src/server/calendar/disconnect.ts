import { Effect, Option } from "effect";
import { CalendarConnections } from "#server/CalendarConnections.ts";
import { GoogleCalendar } from "#server/GoogleCalendar.ts";

export const disconnect = Effect.fn("Calendar.disconnect")(function* (owner: string) {
	const connections = yield* CalendarConnections;
	const found = yield* connections.find(owner);
	if (Option.isNone(found)) {
		return;
	}
	yield* connections.forget(owner);
	if (found.value.accessLostAt === null) {
		yield* (yield* GoogleCalendar)
			.revoke(found.value.refreshToken)
			.pipe(Effect.catch((error) => Effect.logWarning("Google still lists the app of a calendar that was disconnected", error)));
	}
});
