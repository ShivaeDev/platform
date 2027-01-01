import type { Html } from "effect/ui/html";
import type { Said } from "#Said.ts";

export interface FieldNotes {
	readonly error?: Said;
	readonly hint?: Said;
	// Whoever draws the field says the error aloud, as a form does for all its fields in one sentence.
	readonly quiet?: boolean | undefined;
}

// What ties a control to its label, hint and error. `id` tells the fields of one page apart.
export function fieldNotes<M>(h: Html.H<M>, id: string, { error, hint, quiet = false }: FieldNotes) {
	const notes = [
		hint ? { id: `${id}-hint`, look: "kit-hint", words: hint } : undefined,
		error ? { id: `${id}-error`, look: "kit-error", words: error } : undefined,
	].filter((note) => note !== undefined);
	return {
		attributes: {
			"aria-describedby": notes.length === 0 ? undefined : notes.map((note) => note.id).join(" "),
			"aria-invalid": error ? ("true" as const) : undefined,
			id,
		},
		drawn: notes.map((note) =>
			h.p
				.class(note.look)
				.attrs({ id: note.id, role: note.look === "kit-error" && !quiet ? "alert" : undefined })
				.key(note.id)
				.children(note.words),
		),
	};
}

export type FieldAttributes = ReturnType<typeof fieldNotes>["attributes"];
