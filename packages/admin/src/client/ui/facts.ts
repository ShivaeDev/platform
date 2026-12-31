import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

// What is known about one thing of a list, each with its name above it.
export function facts<M, R = never>(h: Html.H<M>, entries: readonly (readonly [string, View.Content<M, R> | string])[]) {
	return h.dl
		.class("grid min-w-0 gap-3 text-sm sm:grid-cols-3")
		.children(...entries.map(([name, value]) => h.div.key(name).children(h.dt.class("text-muted-foreground").children(name), h.dd(value))));
}
