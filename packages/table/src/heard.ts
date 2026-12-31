import type { Html } from "effect/ui/html";

export function heard<M>(h: Html.H<M>, words: string) {
	return h.span.class("table-heard").children(words);
}
