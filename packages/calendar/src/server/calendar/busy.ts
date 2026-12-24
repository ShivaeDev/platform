import { Effect } from "effect";
import { withConnection } from "#server/calendar/withConnection.ts";
import { GoogleCalendar, type TimeRange } from "#server/GoogleCalendar.ts";

export const busy = Effect.fn("Calendar.busy")(function* (owner: string, range: TimeRange) {
	const google = yield* GoogleCalendar;
	return yield* withConnection(owner, ({ refreshToken }) => google.busy(refreshToken, range));
});
