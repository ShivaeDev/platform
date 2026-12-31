import type { Html } from "effect/ui/html";
import { Button } from "#Button.ts";

export interface FailureOptions<M> {
	readonly heading?: string | undefined;
	readonly message: string;
	// Missing where another try cannot help.
	readonly retry?: M | undefined;
	readonly retrying?: boolean | undefined;
	readonly retryLabel?: string | undefined;
	readonly whole?: boolean | undefined;
}

export function Failure<M>(h: Html.H<M>, { heading, message, retry, retryLabel = "Retry", retrying = false, whole = false }: FailureOptions<M>) {
	const again =
		retry !== undefined
		&& Button(h, { variant: whole ? "default" : "outline" })
			.attr("aria-disabled", retrying ? "true" : undefined)
			.on("click", () => (retrying ? undefined : retry))
			.children(retryLabel);
	return (whole ? h.main : h.div)
		.class("kit-state")

		.children(
			heading !== undefined && (whole ? h.h1 : h.h2).class("kit-state-title").children(heading),
			h.p.class("kit-state-words").attr("role", "alert").children(message),
			again && h.div.class("kit-state-actions").children(again),
		);
}
