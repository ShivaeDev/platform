import type { Html } from "effect/ui/html";
import { Field, type FieldOptions } from "#Field.ts";
import type { Suggests } from "#suggesting/Suggests.ts";
import { withSuggests } from "#suggesting/withSuggests.ts";

export interface TextOptions extends FieldOptions {
	readonly suggests?: Suggests | undefined;
}

export function Textarea<M>(h: Html.H<M>, words: string, { suggests, ...options }: TextOptions = {}) {
	const looks = "kit-input kit-textarea";
	return h.textarea
		.class(looks)
		.forward((text) =>
			Field(h, words, options, (attributes) =>
				suggests === undefined ? text.attrs(attributes) : withSuggests(h, text.attrs(attributes), attributes.id, { looks, suggests }),
			),
		);
}
