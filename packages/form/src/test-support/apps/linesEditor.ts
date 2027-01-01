import { Schema } from "effect";
import { InputBox } from "@shivaedev/kit/InputBox.ts";
import type { Own } from "#ui/types/ownControl.ts";

export const Line = Schema.Struct({ text: Schema.String.check(Schema.isNonEmpty({ message: "Write something or remove the line" })) });

// It knows only the value, as an app's editor for a list of objects does.
export function linesEditor({ h, set, value = [] }: Own<readonly (typeof Line.Type)[]>) {
	function box({ text }: typeof Line.Type, at: number) {
		return InputBox(h)
			.key(`${at}`)
			.attr("aria-label", `Line ${at + 1}`)
			.value(text)
			.on("input", (typed) => set(value.with(at, { text: typed.value })));
	}
	return h.div.children(value.map(box));
}
