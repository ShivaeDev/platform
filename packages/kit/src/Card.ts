import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { headed } from "#headed.ts";
import type { Said } from "#Said.ts";

export interface CardOptions<C> {
	readonly action?: C;
	readonly description?: Said;
}

// Returns the box for the card's content, below its heading. Without a title it is only the box.
export function Card<M, C extends View.Content<M, unknown> | undefined = undefined>(h: Html.H<M>, title?: string, options: CardOptions<C> = {}) {
	return h.div.class("kit-card-content").forward((content) => headed(h, "kit-card", title, options, content));
}
