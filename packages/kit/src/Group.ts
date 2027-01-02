import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { FieldOptions } from "#Field.ts";
import { type FieldAttributes, fieldNotes } from "#fieldNotes.ts";
import { idOf } from "#naming/idOf.ts";

export interface GroupOptions extends FieldOptions {
	readonly hasStatus?: boolean | undefined;
	readonly joined?: boolean | undefined;
	// One choice counts. Only then can a screen reader hear that the group is required or wrong; otherwise the words say it.
	readonly one?: boolean | undefined;
	readonly required?: boolean | undefined;
}

// Several controls below one label. Returns the box they stand in. `draw` is for controls that each say what is wrong with them.
export function Group<M, R = never>(
	h: Html.H<M>,
	words: string,
	{ hasStatus, joined, label, one, required, ...said }: GroupOptions = {},
	draw: (attributes: FieldAttributes) => View.Children<M, R> | View.Content<M, R> = () => [],
) {
	const { attributes, drawn } = fieldNotes(h, idOf(h, "group", words), said);
	const notes = [attributes["aria-describedby"], hasStatus ? `${attributes.id}-status` : undefined].filter((id) => id !== undefined);
	return h.div
		.class("kit-choices")
		.attr("data-joined", joined ? "" : undefined)
		.children(draw(attributes))
		.forward((box) =>
			h.fieldset
				.class("kit-field")
				.attrs({
					"aria-describedby": notes.length === 0 ? undefined : notes.join(" "),
					"aria-label": words,
					...(one
						? { "aria-invalid": attributes["aria-invalid"], "aria-required": required ? "true" : undefined, role: "radiogroup" }
						: { "data-wrong": attributes["aria-invalid"] }),
				})
				.children(
					label === "hidden" ? h.legend.class("kit-hidden").children(words) : h.legend.children(h.span.class("kit-label").children(words)),
					box,
					drawn,
				),
		);
}
