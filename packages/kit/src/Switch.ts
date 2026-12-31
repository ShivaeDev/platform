import type { Html } from "effect/ui/html";
import type { FieldNotes } from "#fieldNotes.ts";
import { markedBox } from "#markedBox.ts";

export function Switch<M>(h: Html.H<M>, word: string, notes?: FieldNotes) {
	return markedBox(h, word, notes).class("kit-switch").attr("role", "switch");
}
