import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export interface ChoiceOptions<M = never> {
	readonly group: string;
	// What it shows in place of its words, which only a screen reader says then. It has no look of the kit's own.
	readonly looks?: string | View.Children<M, never> | View.Content<M, never> | undefined;
	readonly many?: boolean | undefined;
}

export function Choice<M>(h: Html.H<M>, words: string, { group, looks, many = false }: ChoiceOptions<M>) {
	return h.input
		.class("kit-hidden")
		.attrs({ "aria-label": looks === undefined ? undefined : words, name: group, type: many ? "checkbox" : "radio" })
		.forward((box) =>
			looks === undefined ? h.label.class("kit-choice").children(box, h.span(words)) : h.label.class("kit-look").children(box, looks),
		);
}
