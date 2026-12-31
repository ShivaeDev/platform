import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { shownValue } from "#shownValue.ts";

// What is known about one thing, each with its name beside it.
export function Facts<M, R = never>(h: Html.H<M>, entries: readonly (readonly [name: string, value: View.Content<M, R> | string | number])[]) {
	return h.dl.class("kit-facts").children(...entries.map(([name, value]) => h.div.key(name).children(h.dt.children(name), h.dd(shownValue(value)))));
}
