import type { Html } from "effect/ui/html";
import { Field, type FieldOptions } from "#Field.ts";

export function Textarea<M>(h: Html.H<M>, words: string, options: FieldOptions = {}) {
	return h.textarea.class("kit-input kit-textarea").forward((text) => Field(h, words, options, (attributes) => text.attrs(attributes)));
}
