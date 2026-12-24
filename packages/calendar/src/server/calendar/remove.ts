import { Effect } from "effect";
import { withConnection } from "#server/calendar/withConnection.ts";
import { GoogleCalendar } from "#server/GoogleCalendar.ts";

export const remove = Effect.fn("Calendar.remove")(function* (owner: string, eventId: string) {
	const google = yield* GoogleCalendar;
	yield* withConnection(owner, (connection) => google.remove(connection, eventId));
});
