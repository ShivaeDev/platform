import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { buttonClass, INPUT } from "#effectui/ui.ts";

interface FormParts<N extends string> {
	readonly error: (field: N) => string | undefined;
	readonly input: View.Part<"input", [field: N], never>;
	readonly label: View.Part<"label", [field: N], never>;
	readonly root: View.Part<"form", [], never>;
	readonly saving: boolean;
}

// The styled pieces of an app. Children keep what they need in the type, because each helper is generic over them.
export function pieces<M>(h: Html.H<M>) {
	return {
		column: <const C extends View.Children<M>>(...children: C) => h.div.class("space-y-3").children(children),
		row: <const C extends View.Children<M>>(...children: C) => h.div.class("flex flex-col gap-3 sm:flex-row").children(children),
		hint: (text: string) => h.p.attr("aria-live", "polite").class("text-muted-foreground text-sm").children(text),
		form: <const C extends View.Children<M>>(form: Pick<FormParts<string>, "root">, ...children: C) =>
			form.root(h.form.class("space-y-3")).children(children),
		field: <N extends string>(form: FormParts<N>, field: N, label: string, placeholder?: string) => {
			const error = form.error(field);
			return h.div
				.class("w-full space-y-2")
				.children(
					form.label(h.label.class("block text-sm font-medium"), field).children(label),
					form.input(h.input.attrs({ placeholder }).class(INPUT), field),
					error && h.p.attr("role", "alert").class("text-destructive text-sm").children(error),
				);
		},
		save: (form: Pick<FormParts<string>, "saving">, label: string, busy: string) =>
			h.button
				.class(buttonClass("default", "sm:mt-7"))
				.disabled(form.saving)
				.children(form.saving ? busy : label),
	};
}
