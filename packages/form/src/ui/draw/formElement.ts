import type { Html } from "effect/ui/html";

// In a page that the build wrote, Enter can come before the app has started. Any other method would then put a password into the address.
export function formElement<M>(h: Html.H<M>) {
	return h.form.class("kit-stack").attr("method", "dialog");
}
