import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Theme } from "@shivaedev/client/ui/Theme.ts";

const Choice = Schema.Literals(["system", "light", "dark"]);
const Message = UiSchema.TaggedEnum({ Chose: { theme: Choice } });

export const ThemePicker = Html.component({ message: Message, model: Schema.Null, name: "ThemePicker", reads: { theme: Theme } }).make({
	init: () => null,
	update: ($, { theme }) => $.run(Theme.set(theme)),
	view: (h) =>
		h.fieldset(
			h.legend("Theme"),
			...Choice.literals.map((theme) =>
				h.label(
					h.input
						.attrs({ type: "radio", value: theme })
						.checked(h.reads.theme === theme)
						.on("change", Message.Chose({ theme })),
					theme,
				),
			),
		),
});
