import type { Html } from "effect/ui/html";
import { fieldAttributes } from "#fieldAttributes.ts";
import { type FieldNotes, fieldNotes } from "#fieldNotes.ts";

// The word beside a box is its label, so what a field says about it stands below both.
export function markedBox<M>(h: Html.H<M>, word: string, notes: FieldNotes | undefined) {
	const box = h.input.attrs({ type: "checkbox", ...(notes === undefined ? {} : fieldAttributes(h, notes)) });
	return box.forward((drawn) => {
		const line = h.label.class("kit-check").children(drawn, h.span(word));
		return notes === undefined ? line : h.div.class("kit-field").children(line, fieldNotes(h, notes).drawn);
	});
}
