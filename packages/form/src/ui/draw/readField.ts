import { Textarea } from "@shivaedev/kit/Textarea.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { titled } from "#ui/draw/words.ts";

// What a form that only shows says in place of a list, a calendar or buttons, which would ask for a press that does nothing. It can be reached and
// copied as every other text.
export function readField(drawing: Drawing, drawable: Drawable, text: string) {
	const { hint, label } = drawable.options;
	return Textarea(drawing.h, titled(drawing, drawable), { hint, label })
		.attrs({ name: drawable.path, placeholder: "–", readonly: "", rows: "1" })
		.value(text);
}
