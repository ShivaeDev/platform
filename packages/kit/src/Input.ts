import type { Html } from "effect/ui/html";

export function Input<M>(h: Html.H<M>) {
	return h.input.class("kit-input");
}
