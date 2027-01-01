import { DateTime, Option, Predicate } from "effect";
import type { Html } from "effect/ui/html";
import type { Day, Days } from "#calendar/Day.ts";
import { whenOf } from "#calendar/whenOf.ts";

// For a machine a span is how long it is, because HTML has no way to write two dates.
function daysIn({ from, to }: Days) {
	return (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
}

// A date without its time. A moment has the date it had where the reader is, and a day of the calendar is the same everywhere.
// A span of days is its first and its last day, in as few words as the reader's language needs.
export function Datestamp<M>(h: Html.H<M>, at: DateTime.DateTime | Date | Day | Days) {
	if (Predicate.hasProperty(at, "from")) {
		return h.time.attr("datetime", `P${daysIn(at)}D`).children(whenOf(at.from, at.to));
	}
	return Option.match(DateTime.make(at), {
		onNone: () => h.time(),
		onSome: (time) =>
			typeof at === "string"
				? h.time.attr("datetime", at).children(DateTime.formatUtc(time, { dateStyle: "medium" }))
				: h.time.attr("datetime", DateTime.formatIso(time)).children(DateTime.formatLocal(time, { dateStyle: "medium" })),
	});
}
