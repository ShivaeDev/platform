import type { Html } from "effect/ui/html";
import { shownValue } from "#shownValue.ts";

// The numbers that a page starts with, each in a box below its name.
export function Figures<M>(h: Html.H<M>, entries: readonly (readonly [name: string, value: number | string])[]) {
	return h.dl.class("kit-figures").children(
		...entries.map(([name, value]) =>
			h.div
				.key(name)
				.class("kit-figure")
				.children(h.dt.children(name), h.dd.children(shownValue(value))),
		),
	);
}
