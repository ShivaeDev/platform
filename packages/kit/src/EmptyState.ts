import type { Html } from "effect/ui/html";
import type { Said } from "#Said.ts";

export interface EmptyStateOptions {
	readonly description?: Said;
}

// Returns the row for what the person can do about it. Its title is no heading: it says what is there below the heading of its card or page.
export function EmptyState<M>(h: Html.H<M>, title: string, { description }: EmptyStateOptions = {}) {
	return h.div
		.class("kit-state-actions")
		.forward((actions) =>
			h.div
				.class("kit-state")
				.children(h.p.class("kit-state-title").children(title), description && h.p.class("kit-state-words").children(description), actions),
		);
}
