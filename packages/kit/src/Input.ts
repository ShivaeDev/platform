import type { Html } from "effect/ui/html";
import { Field, type FieldOptions } from "#Field.ts";
import { InputBox } from "#InputBox.ts";

export function Input<M>(h: Html.H<M>, words: string, options: FieldOptions = {}) {
	return InputBox(h).forward((input) => Field(h, words, options, (attributes) => input.attrs(attributes)));
}
