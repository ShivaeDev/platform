import { Effect } from "effect";
import { CalendarConnections } from "#server/CalendarConnections.ts";
import { withConnection } from "#server/calendar/withConnection.ts";
import { type CalendarEvent, GoogleCalendar } from "#server/GoogleCalendar.ts";

export const put = Effect.fn("Calendar.put")(function* (owner: string, event: CalendarEvent) {
	const google = yield* GoogleCalendar;
	const connections = yield* CalendarConnections;
	yield* withConnection(owner, (connection) =>
		Effect.gen(function* () {
			const calendarId = yield* google.put(connection, event);
			if (calendarId !== connection.calendarId) {
				yield* connections.updateVoid({ calendarId, owner }, { columns: ["calendarId"] });
			}
		}),
	);
});
