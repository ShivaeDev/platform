import { Effect, Option } from "effect";
import { CalendarConnections } from "#server/CalendarConnections.ts";
import { GoogleCalendar } from "#server/GoogleCalendar.ts";

export type ConnectionState = "access lost" | "connected" | "not connected" | "not offered";

export const connection = Effect.fn("Calendar.connection")(function* (owner: string) {
	if (!(yield* GoogleCalendar).offered) {
		return "not offered" satisfies ConnectionState;
	}
	const found = yield* (yield* CalendarConnections).findOne({ where: { owner } });
	if (Option.isNone(found)) {
		return "not connected" satisfies ConnectionState;
	}
	return found.value.accessLostAt === null ? ("connected" satisfies ConnectionState) : ("access lost" satisfies ConnectionState);
});
