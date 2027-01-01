import { DateTime } from "effect";
import { addDays, type Day } from "@shivaedev/identity/day.ts";
import type { CalendarEvent, EventDays, Moment } from "#CalendarEvent.ts";

const LAST_DAY = "9999-12-31";

function millis(moment: Moment) {
	return moment instanceof Date ? moment.getTime() : DateTime.toEpochMillis(moment);
}

// What ends before it starts, such as a party until 1:00 that somebody entered on one date, is known only by its start.
export function spanOf(when: CalendarEvent["when"]): EventDays | { readonly end: Date; readonly start: Date } {
	if (typeof when === "string") {
		return { from: when, to: when };
	}
	if ("start" in when) {
		const start = millis(when.start);
		return { end: new Date(Math.max(start, millis(when.end ?? when.start))), start: new Date(start) };
	}
	const isReversed = when.to < when.from;
	return { from: when.from, to: isReversed ? when.from : when.to };
}

// A calendar ends whole days on the first day that is no longer part of them. Nothing comes after the last day that a Day can hold.
export function dayAfter(day: Day) {
	return day === LAST_DAY ? day : addDays(day, 1);
}
