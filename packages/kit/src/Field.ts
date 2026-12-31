import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { type FieldAttributes, type FieldNotes, fieldNotes } from "#fieldNotes.ts";
import { idOf } from "#naming/idOf.ts";

export interface FieldOptions extends FieldNotes {
	// The label is only for a screen reader.
	readonly label?: "hidden" | undefined;
}

// A field whose control has something beside it: `draw` puts the attributes on the control itself.
export function Field<M, C extends View.Content<M, unknown>>(
	h: Html.H<M>,
	words: string,
	{ label, ...said }: FieldOptions,
	draw: (attributes: FieldAttributes) => C,
) {
	const notes = fieldNotes(h, idOf(h, "field", words), said);
	return h.div.class("kit-field").children(
		h.label
			.class(label === "hidden" ? "kit-hidden" : "kit-label")
			.attr("for", notes.attributes.id)
			.children(words),
		draw(notes.attributes),
		notes.drawn,
	);
}
