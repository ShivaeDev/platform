import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { type FieldAttributes, fieldAttributes } from "#fieldAttributes.ts";
import { type FieldNotes, fieldNotes } from "#fieldNotes.ts";

export interface FieldWords extends FieldNotes {
	readonly label: string;
	readonly labelHidden?: boolean | undefined;
}

export interface DrawnFieldOptions<C> extends FieldWords {
	readonly draw: (attributes: FieldAttributes) => C;
}

// A field whose control has something beside it: `draw` puts the attributes on the control itself.
export function DrawnField<M, C extends View.Content<M, unknown>>(
	h: Html.H<M>,
	{ draw, label, labelHidden = false, ...notes }: DrawnFieldOptions<C>,
) {
	const attributes = fieldAttributes(h, notes);
	return h.div.class("kit-field").children(
		h.label
			.class(labelHidden ? "kit-hidden" : "kit-label")
			.attr("for", attributes.id)
			.children(label),
		draw(attributes),
		fieldNotes(h, notes).drawn,
	);
}
