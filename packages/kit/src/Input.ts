import type { Html } from "effect/ui/html";
import { Field } from "#Field.ts";
import { InputBox } from "#InputBox.ts";
import { withSuggests } from "#suggesting/withSuggests.ts";
import type { TextOptions } from "#Textarea.ts";

export function Input<M>(h: Html.H<M>, words: string, { suggests, ...options }: TextOptions = {}) {
	return InputBox(h).forward((input) =>
		Field(h, words, options, (attributes) =>
			suggests === undefined ? input.attrs(attributes) : withSuggests(h, input.attrs(attributes), attributes.id, { looks: "kit-input", suggests }),
		),
	);
}
