import type { Html } from "effect/ui/html";

export function Row<M>(h: Html.H<M>) {
	return h.div.class("kit-row");
}
