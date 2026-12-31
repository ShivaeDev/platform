import type { Html } from "effect/ui/html";

// The buttons at the end of a dialog, a sheet or a form. The last one is the one to press: on a phone it stands on top.
export function Actions<M>(h: Html.H<M>) {
	return h.div.class("kit-actions");
}
