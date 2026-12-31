import type { Html } from "effect/ui/html";

export interface ChoiceOptions {
	readonly group: string;
	readonly many?: boolean | undefined;
	readonly word: string;
}

export function Choice<M>(h: Html.H<M>, { group, many = false, word }: ChoiceOptions) {
	return h.input
		.class("kit-hidden")
		.attrs({ name: group, type: many ? "checkbox" : "radio" })
		.forward((box) => h.label.class("kit-choice").children(box, h.span(word)));
}
