import type { Html } from "effect/ui/html";

export function Stack<M>(h: Html.H<M>) {
	return h.div.class("kit-stack");
}
