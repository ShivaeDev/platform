import type { Html } from "effect/ui/html";

export function quiet<M>(h: Html.H<M>, words: string) {
	return h.p.class("text-muted-foreground text-sm").children(words);
}
