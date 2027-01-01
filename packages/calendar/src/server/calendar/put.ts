import { Effect } from "effect";
import type { CalendarEvent } from "#CalendarEvent.ts";
import { requireIds } from "#eventId.ts";
import { CalendarConnections } from "#server/CalendarConnections.ts";
import { withConnection } from "#server/calendar/withConnection.ts";
import { GoogleCalendar } from "#server/GoogleCalendar.ts";

export const put = Effect.fn("Calendar.put")(function* (owner: string, event: CalendarEvent) {
	yield* requireIds([event]);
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
