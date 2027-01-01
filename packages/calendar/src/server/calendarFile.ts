import { DateTime, Effect } from "effect";
import { HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { CalendarEvent } from "#CalendarEvent.ts";
import { requireIds } from "#eventId.ts";
import { calendarText } from "#server/calendarText.ts";
import { fileName } from "#server/fileName.ts";

// Required, because a cancelled event that is left out of the file stays in the calendar of everybody who added it.
export interface FiledEvent extends Omit<CalendarEvent, "cancelled"> {
	readonly cancelled: boolean;
}

export const calendarFile = Effect.fn("Calendar.calendarFile")(function* (events: readonly FiledEvent[]) {
	const [first, ...others] = events;
	if (first === undefined) {
		return HttpServerResponse.text("This event is no longer there.", { status: HttpStatus.fromLiteral("NotFound") });
	}
	yield* requireIds(events);
	const { host } = new URL((yield* Effect.orDie(publicOrigin)).origin);
	const now = DateTime.toDateUtc(yield* DateTime.now);
	// An iPhone offers to add an event that it is shown, and only saves one that comes as an attachment.
	return HttpServerResponse.text(calendarText(events, { host, now }), {
		contentType: "text/calendar; charset=utf-8",
		headers: { "content-disposition": `inline; filename="event.ics"; filename*=UTF-8''${fileName(others.length > 0 ? "events" : first.title)}` },
	});
});
