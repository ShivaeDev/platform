import type { Html } from "effect/ui/html";
import { fieldNotes } from "#fieldNotes.ts";

export interface ChoicesOptions {
	readonly error?: string | undefined;
	readonly hint?: string | undefined;
	readonly joined?: boolean | undefined;
	readonly label: string;
	readonly labelHidden?: boolean | undefined;
	readonly many?: boolean | undefined;
	readonly name: string;
	readonly required?: boolean | undefined;
}

// Only a group where one choice counts can be required or wrong for a screen reader; for the others the words say it.
function oneOf({ error, required }: ChoicesOptions) {
	return { "aria-invalid": error === undefined ? undefined : "true", "aria-required": required ? "true" : undefined, role: "radiogroup" } as const;
}

export function Choices<M>(h: Html.H<M>, options: ChoicesOptions) {
	const notes = fieldNotes(h, options);
	return h.div
		.class("kit-choices")
		.attr("data-joined", options.joined ? "" : undefined)
		.forward((box) =>
			h.fieldset
				.class("kit-field")
				.attrs({ ...(options.many ? {} : oneOf(options)), "aria-describedby": notes.describedBy })
				.children(h.legend.class(options.labelHidden ? "kit-hidden" : "kit-label").children(options.label), box, notes.drawn),
		);
}
