import { Input } from "@shivaedev/kit/Input.ts";
import { Textarea } from "@shivaedev/kit/Textarea.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { titled, wordsOf } from "#ui/draw/words.ts";
import type { Common, TextPlan } from "#ui/schema/Plan.ts";

export function textField(drawing: Drawing, drawable: Drawable, plan: Common & TextPlan) {
	const { form, h } = drawing;
	const {
		options: { autocomplete, enter, placeholder, sets, suggests },
		path,
	} = drawable;
	drawing.drawn.sendsMore ||= enter === "saves";
	const attrs = {
		placeholder: drawing.readOnly ? "–" : placeholder,
		...(drawing.readOnly && { rows: "1" }),
		...(autocomplete !== undefined && { autocomplete }),
	};
	const label = titled(drawing, drawable);
	const words = { ...wordsOf(drawing, drawable), suggests: drawing.readOnly ? undefined : suggests };
	const field = { path, plan, saves: enter === "saves" && !drawing.readOnly, sets };
	drawing.drawn.reads.set(path, String);
	// Whoever writes a message, or only reads, sees all of it.
	const isWords = !("type" in plan.attrs || "inputmode" in plan.attrs);
	return plan.long || (isWords && (enter === "saves" || drawing.readOnly)) || form.hasLines(path)
		? form.input(Textarea(h, label, words), field).attrs(attrs)
		: form.input(Input(h, label, words), field).attrs(attrs);
}
