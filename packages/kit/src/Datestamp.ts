import { type Brand, DateTime, Option } from "effect";
import type { Html } from "effect/ui/html";

// `Day` of `@shivaedev/identity`, known by its brand, so the kit needs no package for it.
type Day = Brand.Branded<string, "@shivaedev/identity/Day">;

// A date without its time. A moment has the date it had where the reader is, and a day of the calendar is the same everywhere.
export function Datestamp<M>(h: Html.H<M>, at: DateTime.DateTime | Date | Day) {
	return Option.match(DateTime.make(at), {
		onNone: () => h.time(),
		onSome: (time) =>
			typeof at === "string"
				? h.time.attr("datetime", at).children(DateTime.formatUtc(time, { dateStyle: "medium" }))
				: h.time.attr("datetime", DateTime.formatIso(time)).children(DateTime.formatLocal(time, { dateStyle: "medium" })),
	});
}
