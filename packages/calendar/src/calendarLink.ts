import { Schema } from "effect";
import { namedHost } from "@shivaedev/contract/namedHost.ts";
import type { CalendarEvent } from "#CalendarEvent.ts";
import { LINK_PATH, LinkedEvent } from "#LinkedEvent.ts";
import { spanOf } from "#spanOf.ts";

const encode = Schema.encodeSync(LinkedEvent);

// The address carries the event, so it also opens in the browser of a phone, where nobody is signed in. Only an installed app has to name its
// host.
export function calendarLink({ description, id, place, title, when }: CalendarEvent) {
	return `${namedHost()?.origin ?? ""}${LINK_PATH}/${encode({ description, id, place, title, when: spanOf(when) })}`;
}
