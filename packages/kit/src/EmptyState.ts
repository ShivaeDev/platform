import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export interface EmptyStateOptions<C> {
	readonly description: string;
	readonly picture?: C;
	readonly title: string;
	// It is the page itself, such as one that does not exist, and not a part of it.
	readonly whole?: boolean | undefined;
}

// Returns the row for what the person can do about it.
export function EmptyState<M, C extends View.Content<M, unknown> | undefined = undefined>(
	h: Html.H<M>,
	{ description, picture, title, whole = false }: EmptyStateOptions<C>,
) {
	return h.div.class("kit-state-actions").forward((actions) =>
		(whole ? h.main : h.div)
			.class("kit-state")

			.children(
				picture !== undefined && h.div.class("kit-state-picture").attr("aria-hidden", "true").children(picture),
				(whole ? h.h1 : h.h2).class("kit-state-title").children(title),
				h.p.class("kit-state-words").children(description),
				actions,
			),
	);
}
