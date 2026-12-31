import type { Html } from "effect/ui/html";
import { headed } from "#headed.ts";
import type { Said } from "#Said.ts";

export interface ListOptions {
	readonly description?: Said;
}

// Returns the box for its rows: `ListRow`, `ListLink`, `Switch` and `Checkbox`, and a paragraph between them.
export function List<M>(h: Html.H<M>, title?: string, options: ListOptions = {}) {
	return h.div.class("kit-list-rows").forward((rows) => headed(h, "kit-list", title, options, rows));
}
