import type { Html } from "effect/ui/html";
import { type ButtonLook, buttonLook } from "#buttonLook.ts";

export function ButtonLink<M>(h: Html.H<M>, look: ButtonLook = {}) {
	return h.a.class("kit-button").attrs(buttonLook(look));
}
