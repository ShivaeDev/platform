import { Input } from "@shivaedev/kit/Input.ts";
import { Textarea } from "@shivaedev/kit/Textarea.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { titled, wordsOf } from "#ui/draw/words.ts";
import type { Common, TextPlan } from "#ui/schema/Plan.ts";

export function textField(drawing: Drawing, drawable: Drawable, plan: Common & TextPlan) {
	const { form, h } = drawing;
	const {
		options: { autocomplete, enter, placeholder, sets },
		path,
	} = drawable;
	drawing.drawn.sendsMore ||= enter === "saves";
	const attrs = {
		placeholder,
		...(autocomplete !== undefined && { autocomplete }),
		...(autocomplete === "one-time-code" && { inputmode: "numeric" }),
	};
	const label = titled(drawable);
	const words = wordsOf(drawing, drawable);
	const field = { path, plan, saves: enter === "saves", sets };
	drawing.drawn.reads.set(path, String);
	const isMessage = enter === "saves" && !("type" in plan.attrs) && !("inputmode" in plan.attrs);
	return plan.long || isMessage || form.hasLines(path)
		? form.input(Textarea(h, label, words), field).attrs(attrs)
		: form.input(Input(h, label, words), field).attrs(attrs);
}
