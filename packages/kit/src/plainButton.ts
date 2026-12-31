import type { Html } from "effect/ui/html";
import { type ButtonLook, buttonLook } from "#buttonLook.ts";

export function plainButton<M>(h: Html.H<M>, look: ButtonLook = {}) {
	return h.button.class("kit-button").attrs({ ...buttonLook(look), type: "button" });
}
