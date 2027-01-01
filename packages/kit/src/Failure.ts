import type { Html } from "effect/ui/html";
import { Button } from "#Button.ts";

export interface FailureOptions<M> {
	readonly heading?: string | undefined;
	// Missing where another try cannot help.
	readonly retry?: M | undefined;
	readonly retrying?: boolean | undefined;
	readonly retryLabel?: string | undefined;
	readonly whole?: boolean | undefined;
}

export function Failure<M>(
	h: Html.H<M>,
	words: string,
	{ heading, retry, retryLabel = "Try again", retrying = false, whole = false }: FailureOptions<M> = {},
) {
	const again = retry !== undefined && Button(h, retryLabel, { disabled: retrying, variant: whole ? "default" : "outline" }).on("click", retry);
	return (whole ? h.main : h.div).class("kit-state").children(
		heading !== undefined && (whole ? h.h1 : h.p).class("kit-state-title").children(heading),
		// A new element each time, so that a screen reader says it again when another try fails with the same words.
		h.p
			.key(retrying ? "retrying" : "failed")
			.class("kit-state-words")
			.attr("role", retrying ? undefined : "alert")
			.children(words),
		again && h.div.class("kit-state-actions").children(again),
	);
}
