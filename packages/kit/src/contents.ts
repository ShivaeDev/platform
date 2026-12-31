import type { Html } from "effect/ui/html";

// A place for several things where Effect wants one element. Nothing sees it.
export function contents<M>(h: Html.H<M>) {
	return h.span.class("kit-contents");
}
