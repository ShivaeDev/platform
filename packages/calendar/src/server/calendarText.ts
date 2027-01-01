import type { Day } from "@shivaedev/identity/day.ts";
import type { CalendarEvent } from "#CalendarEvent.ts";
import type { FiledEvent } from "#server/calendarFile.ts";
import { foldedLine } from "#server/foldedLine.ts";
import { dayAfter, spanOf } from "#spanOf.ts";

interface Made {
	readonly host: string;
	readonly now: Date;
}

const MINUTE = 60_000;
const NOBODY_ELSES = /@|^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu;

function stamp(at: Date) {
	return `${at.toISOString().slice(0, 19).replaceAll(/[-:]/gu, "")}Z`;
}

function date(day: Day) {
	return `;VALUE=DATE:${day.replaceAll("-", "")}`;
}

function text(value: string) {
	return value
		.replaceAll(/\r\n?/gu, "\n")
		.replaceAll(/[\\;,]/gu, String.raw`\$&`)
		.replaceAll("\n", String.raw`\n`);
}

// A person's calendar holds the events of many apps, and another one may count its bookings too.
function uid(id: string, host: string) {
	return NOBODY_ELSES.test(id) ? id : `${id}@${host}`;
}

function timeLines(when: CalendarEvent["when"]) {
	const span = spanOf(when);
	if ("from" in span) {
		return [`DTSTART${date(span.from)}`, `DTEND${date(dayAfter(span.to))}`, "TRANSP:TRANSPARENT"];
	}
	const start = stamp(span.start);
	const end = stamp(span.end);
	// An end has to be later than the start, and Exchange refuses an event with neither an end nor a duration.
	return [`DTSTART:${start}`, end === start ? "DURATION:PT0S" : `DTEND:${end}`];
}

function eventLines({ cancelled, description, id, place, title, when }: FiledEvent, { host, now }: Made) {
	return [
		"BEGIN:VEVENT",
		`UID:${text(uid(id, host))}`,
		`DTSTAMP:${stamp(now)}`,
		`SEQUENCE:${Math.floor(now.getTime() / MINUTE)}`,
		...timeLines(when),
		`SUMMARY:${text(title)}`,
		...(place ? [`LOCATION:${text(place)}`] : []),
		...(description ? [`DESCRIPTION:${text(description)}`] : []),
		`STATUS:${cancelled ? "CANCELLED" : "CONFIRMED"}`,
		"END:VEVENT",
	];
}

export function calendarText(events: readonly FiledEvent[], made: Made) {
	return [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//ShivaeDev//Platform//EN",
		...events.flatMap((event) => eventLines(event, made)),
		"END:VCALENDAR",
		"",
	]
		.map(foldedLine)
		.join("\r\n");
}
