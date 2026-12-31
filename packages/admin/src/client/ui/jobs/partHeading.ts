import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";

interface Reading<M> {
	readonly refresh: M;
	readonly refreshing: boolean;
}

export function partHeading<M>(h: Html.H<M>, title: string, { refresh, refreshing }: Reading<M>) {
	return h.div.class("flex items-center justify-between gap-4").children(
		h.h2.class("min-w-0 text-lg font-semibold wrap-anywhere").children(title),
		Button(h, { variant: "outline" })
			.attr("aria-disabled", refreshing ? "true" : undefined)
			.on("click", () => (refreshing ? undefined : refresh))
			.children("Refresh"),
	);
}
