import { Field } from "@shivaedev/kit/Field.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import { Textarea } from "@shivaedev/kit/Textarea.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { wordsOf } from "#ui/draw/words.ts";
import type { Common, TextPlan } from "#ui/schema/Plan.ts";

export function textField(drawing: Drawing, drawable: Drawable, plan: Common & TextPlan) {
	const { form, h } = drawing;
	const {
		options: { autocomplete, placeholder, sets },
		path,
	} = drawable;
	const attrs = { placeholder, ...(autocomplete !== undefined && { autocomplete }) };
	const words = wordsOf(drawing, drawable);
	const field = { path, plan, sets };
	return plan.long || form.hasLines(path)
		? Field(h, { ...words, control: form.input(Textarea(h), field).attrs(attrs) })
		: Field(h, { ...words, control: form.input(Input(h), field).attrs(attrs) });
}
