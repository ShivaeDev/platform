import type { Html } from "effect/ui/html";

// The box alone, for a field that is made of several.
export function InputBox<M>(h: Html.H<M>) {
	return h.input.class("kit-input");
}
