import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { idOf } from "#naming/idOf.ts";
import type { Said } from "#Said.ts";

interface Beside<C> {
	readonly action?: C | undefined;
	readonly description?: Said;
	// The page says the title already, so only a screen reader hears it here.
	readonly label?: "hidden" | undefined;
}

// A box and what stands above it. A screen reader finds the box by its heading.
export function headed<M, R, C extends View.Content<M, unknown> | undefined = undefined>(
	h: Html.H<M>,
	look: "kit-card" | "kit-list",
	title: string | undefined,
	{ action, description, label }: Beside<C>,
	box: View.BuilderRef<M, R> | View.Element<M, R>,
) {
	if (title === undefined) {
		return h.div.class(look).children(box);
	}
	const id = idOf(h, look, title);
	return h.section
		.class(look)
		.attr("aria-labelledby", id)
		.children(
			h.header.class(`${look}-header`).children(
				h.h2
					.class(label === "hidden" ? "kit-hidden" : `${look}-title`)
					.attr("id", id)
					.children(title),
				description && h.p.class("kit-hint").children(description),
				action !== undefined && h.div.class("kit-card-action").children(action),
			),
			box,
		);
}
