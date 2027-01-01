import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Name } from "#naming/Name.ts";

// What stands on the page until the calendar's code is there. It has the calendar's name, because a name has to be read at each drawing, and in
// production nothing else reads it until then: the calendar would be a new one after each press and forget the first day.
export function heldPlace<M>(h: Html.H<M>, name: Name, { _tag }: Component.Lazy.Result) {
	const words = _tag === "Failure" ? h.p.class("kit-error").children("The calendar did not load. Open this page again.") : null;
	return h.div.class("kit-calendar").key(name.text).children(words);
}
