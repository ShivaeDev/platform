import type { Layer } from "effect";
import { Schema } from "effect";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { services } from "#test/uses/services.ts";

const Said = UiSchema.TaggedEnum({ Said: { about: Schema.optional(Schema.Unknown), id: Schema.String } });
type Said = typeof Said.Type;

// The message of a story. `about` is what else a real one carries.
export function says(id: string, about?: unknown) {
	return Said.Said({ about, id });
}

export type SaidView = (h: Html.H<Said>, has: (id: string) => boolean) => View.Input<Said, Layer.Success<typeof services>>;

// A page that keeps what was said and draws a story's view again with it. Its last box is for what happens elsewhere.
export function saidPage(view: SaidView) {
	return Html.component({ message: Said, model: Schema.Array(Schema.String), name: "SaidPage" }).make({
		init: () => [],
		update: { Said: ($, { id }) => $.set([...$.model, id]) },
		view: (h, said) =>
			h.main(
				h.div(view(h, (id) => said.includes(id))),
				h.output(said.join()),
				h.textarea.attr("aria-label", "elsewhere").on("input", ({ value }) => says(value)),
			),
	});
}
