import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { DrawnField, type FieldWords } from "#DrawnField.ts";

export type FieldControl = View.PartTarget<"input" | "select" | "textarea">;

export interface FieldOptions<B> extends FieldWords {
	readonly control: B;
}

export function Field<M, B extends FieldControl & View.Content<M, unknown>>(h: Html.H<M>, { control, ...words }: FieldOptions<B>) {
	return DrawnField(h, {
		...words,
		draw: (attributes): ReturnType<B["attr"]> =>
			control.attr("id", attributes.id).attr("aria-describedby", attributes["aria-describedby"]).attr("aria-invalid", attributes["aria-invalid"]),
	});
}
