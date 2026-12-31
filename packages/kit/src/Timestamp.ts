import { DateTime, Option } from "effect";
import type { Html } from "effect/ui/html";

// A day and time in the words and the time zone of the person who reads it.
export function Timestamp<M>(h: Html.H<M>, at: DateTime.DateTime | Date) {
	return Option.match(DateTime.make(at), {
		onNone: () => h.time(),
		onSome: (time) =>
			h.time.attr("datetime", DateTime.formatIso(time)).children(DateTime.formatLocal(time, { dateStyle: "medium", timeStyle: "short" })),
	});
}
