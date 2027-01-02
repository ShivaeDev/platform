import { Field } from "@shivaedev/kit/Field.ts";
import { SelectBox } from "@shivaedev/kit/SelectBox.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { mustBeMade } from "#ui/draw/foundField.ts";
import { wordsOf } from "#ui/draw/words.ts";

// A field that offers nothing says why. It takes the focus already, so nobody tabs past a field that gets its choices behind them, and a new row
// or a refused save leads to it.
export function emptyList(drawing: Drawing, drawable: Drawable, { busy, says }: { readonly busy: boolean; readonly says: string }) {
	const { h } = drawing;
	return Field(h, drawable.label, wordsOf(drawing, drawable), (attributes) =>
		SelectBox(h)
			.attrs({ ...attributes, "aria-busy": busy ? "true" : undefined, "aria-required": mustBeMade(drawable.plan) ? "true" : undefined })
			.children(h.option.attr("value", "-1").children(says)),
	);
}
