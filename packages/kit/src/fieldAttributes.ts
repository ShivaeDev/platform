import type { Html } from "effect/ui/html";
import { type FieldNotes, fieldNotes } from "#fieldNotes.ts";

export type FieldAttributes = ReturnType<typeof fieldAttributes>;

// What ties a control to its label, hint and error.
export function fieldAttributes<M>(h: Html.H<M>, notes: FieldNotes) {
	return {
		"aria-describedby": fieldNotes(h, notes).describedBy,
		"aria-invalid": notes.error === undefined ? undefined : ("true" as const),
		id: h.id(notes.name),
	};
}
