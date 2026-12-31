import type { Html } from "effect/ui/html";

export function Textarea<M>(h: Html.H<M>) {
	return h.textarea.class("kit-input kit-textarea");
}
