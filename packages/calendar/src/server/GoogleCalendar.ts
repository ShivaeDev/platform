import { Context, type Effect, type Option, type Redacted } from "effect";
import type { CalendarAccessLost, CalendarUnavailable } from "#server/failures.ts";

export interface TimeRange {
	readonly end: Date;
	readonly start: Date;
}

export interface CalendarEvent extends TimeRange {
	readonly description?: string;
	readonly id: string;
	readonly title: string;
}

export interface CalendarGrant {
	readonly calendarId: string;
	readonly refreshToken: Redacted.Redacted<string>;
}

type Failure = CalendarAccessLost | CalendarUnavailable;

export class GoogleCalendar extends Context.Service<
	GoogleCalendar,
	{
		readonly authorizeUrl: (state: string) => Effect.Effect<string, CalendarUnavailable>;
		readonly busy: (refreshToken: Redacted.Redacted<string>, range: TimeRange) => Effect.Effect<readonly TimeRange[], Failure>;
		// None when the person left out one of the permissions on Google's page.
		readonly connect: (code: string, earlierCalendarId: string | undefined) => Effect.Effect<Option.Option<CalendarGrant>, CalendarUnavailable>;
		readonly offered: boolean;
		// The id of the calendar that has the event now, a new one when the person deleted the app's calendar.
		readonly put: (grant: CalendarGrant, event: CalendarEvent) => Effect.Effect<string, Failure>;
		readonly remove: (grant: CalendarGrant, eventId: string) => Effect.Effect<void, Failure>;
		readonly revoke: (refreshToken: Redacted.Redacted<string>) => Effect.Effect<void, CalendarUnavailable>;
	}
>()("@shivaedev/calendar/GoogleCalendar") {}
