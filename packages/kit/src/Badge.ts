import type { Html } from "effect/ui/html";

export interface BadgeLook {
	readonly variant?: "default" | "destructive" | "outline" | "secondary" | undefined;
}

export function Badge<M>(h: Html.H<M>, { variant = "default" }: BadgeLook = {}) {
	return h.span.class("kit-badge").attr("data-variant", variant);
}
