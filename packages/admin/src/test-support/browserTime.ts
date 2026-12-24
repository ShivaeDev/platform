import { DateTime } from "effect";

// The runner's own locale, as a browser's, with the zone given, so a view's time matches only when it used the browser's zone.
export function browserTime(instant: DateTime.DateTime | string | undefined, timeZone: string) {
	return DateTime.format(DateTime.makeUnsafe(instant ?? ""), { dateStyle: "medium", timeStyle: "short", timeZone });
}

export function browserTimeElement(value: string, timeZone: string) {
	return { text: browserTime(value, timeZone), value };
}
