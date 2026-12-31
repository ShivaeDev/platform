import type { Html } from "effect/ui/html";
import { type ButtonLook, buttonLook } from "#buttonLook.ts";

// Does nothing by itself, so a button inside a form saves it only where the page chains `.attr("type", "submit")`.
export function Button<M>(h: Html.H<M>, look: ButtonLook = {}) {
	return h.button.class("kit-button").attrs({ ...buttonLook(look), type: "button" });
}
