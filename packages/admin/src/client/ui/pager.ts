import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";

interface Pages<M> {
	readonly label: string;
	// Left out on the first page and on the last.
	readonly next: M | undefined;
	readonly page?: number;
	readonly previous: M | undefined;
	readonly refreshing: boolean;
	readonly things?: string;
}

export function pager<M>(h: Html.H<M>, { label, next, page, previous, refreshing, things = "" }: Pages<M>) {
	function button(words: string, message: M | undefined) {
		const usable = message !== undefined && !refreshing;
		return Button(h, { variant: "outline" })
			.attr("aria-disabled", usable ? undefined : "true")
			.on("click", () => (usable ? message : undefined))
			.children(`${words}${things}`);
	}
	return h.nav
		.class("mt-4 flex flex-wrap items-center gap-3")
		.attr("aria-label", label)
		.children(
			button("Previous", previous),
			page !== undefined && h.span.class("text-muted-foreground text-sm").children(`Page ${page}`),
			button("Next", next),
		);
}
