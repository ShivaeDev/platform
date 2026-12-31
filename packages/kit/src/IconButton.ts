import type { Html } from "effect/ui/html";
import { Button } from "#Button.ts";
import type { ButtonLook } from "#buttonLook.ts";

export interface IconButtonOptions extends ButtonLook {
	readonly label: string;
}

export function IconButton<M>(h: Html.H<M>, { label, ...look }: IconButtonOptions) {
	return Button(h, { variant: "ghost", ...look })
		.class("kit-icon-button")
		.attr("aria-label", label);
}
