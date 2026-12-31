import type { Html } from "effect/ui/html";

export interface NoticeLook {
	readonly tone?: "danger" | "info" | "success" | undefined;
}

// Bad news interrupts a screen reader, and everything else waits for it.
export function Notice<M>(h: Html.H<M>, words: string, { tone = "info" }: NoticeLook = {}) {
	return h.div
		.class("kit-notice")
		.attrs({ "data-tone": tone, role: tone === "danger" ? "alert" : "status" })
		.children(words);
}
