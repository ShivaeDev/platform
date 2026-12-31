import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Theme } from "@shivaedev/client/ui/Theme.ts";
import { Select } from "@shivaedev/kit/Select.ts";

const Choice = Schema.Literals(["system", "light", "dark"]);
const Message = UiSchema.TaggedEnum({ Chose: { theme: Choice } });
const CHOICES = [
	["system", "System"],
	["light", "Light"],
	["dark", "Dark"],
] as const;

export const ThemePicker = Html.component({ message: Message, model: Schema.Null, name: "ThemePicker", reads: { theme: Theme } }).make({
	init: () => null,
	update: ($, { theme }) => $.run(Theme.set(theme)),
	view: (h) => Select(h, "Theme", CHOICES, { onPick: (theme) => Message.Chose({ theme }), value: h.reads.theme }),
});
