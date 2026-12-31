import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export interface CardOptions<C> {
	readonly action?: C;
	readonly description?: string | undefined;
	readonly title: string;
}

// Returns the box for the card's content, below its heading.
export function Card<M, C extends View.Content<M, unknown> | undefined = undefined>(h: Html.H<M>, { action, description, title }: CardOptions<C>) {
	const id = h.id("card", title);
	return h.div.class("kit-card-content").forward((content) =>
		h.section
			.class("kit-card")
			.attr("aria-labelledby", id)
			.children(
				h.header
					.class("kit-card-header")
					.children(
						h.h2.class("kit-card-title").attr("id", id).children(title),
						action !== undefined && h.div.class("kit-card-action").children(action),
						description !== undefined && h.p.class("kit-hint").children(description),
					),
				content,
			),
	);
}
