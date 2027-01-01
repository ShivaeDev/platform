import type { Html } from "effect/ui/html";

export interface BadgeOptions {
	readonly variant?: "default" | "destructive" | "dot" | "outline" | "secondary" | undefined;
}

export function Badge<M>(h: Html.H<M>, words: string, { variant = "default" }: BadgeOptions = {}) {
	return h.span.class("kit-badge").attr("data-variant", variant).children(words);
}
