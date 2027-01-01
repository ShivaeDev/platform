import type { DateTime } from "effect";
import type { Day } from "@shivaedev/identity/day.ts";

export type Moment = Date | DateTime.DateTime;

export interface EventDays {
	readonly from: Day;
	readonly to: Day;
}

export interface EventTime {
	readonly end: Moment | null;
	readonly start: Moment;
}

// Written out, because the compiler names an interface in an error where it would print every field of a schema's type.
export interface CalendarEvent {
	// Nothing but a file can call an event off, and one that is called off must not be added.
	readonly cancelled?: never;
	readonly description?: string | null | undefined;
	readonly id: string;
	readonly place?: string | null | undefined;
	readonly title: string;
	readonly when: Day | EventDays | EventTime;
}
