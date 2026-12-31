import { Choices } from "@shivaedev/kit/Choices.ts";
import { fieldAttributes } from "@shivaedev/kit/fieldAttributes.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { errorAt, wordsOf } from "#ui/draw/words.ts";
import type { Common, ListPlan } from "#ui/schema/Plan.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";

export function momentField(drawing: Drawing, drawable: Drawable) {
	const { form, h } = drawing;
	const {
		label,
		options: { zone = "UTC" },
		path,
	} = drawable;
	const words = wordsOf(drawing, drawable);
	return Choices(h, { ...words, many: true }).children(
		(["date", "time"] as const).map((part) =>
			form
				.moment(Input(h).key(part), path, part, zone)
				.attrs({ ...fieldAttributes(h, words), "aria-label": `${label}, ${part}`, id: h.id(path, part) }),
		),
	);
}

// One box for each item and an empty one for the next.
export function listField(drawing: Drawing, drawable: Drawable, plan: Common & ListPlan) {
	const { drawn, form, h } = drawing;
	const { label, path } = drawable;
	const filled = itemsIn(form.drafts[path]).findLastIndex((box) => String(box).trim() !== "") + 1;
	const boxes = Array.from({ length: Math.min(filled + 1, plan.most) }, (_, at) => ({ id: `${path}.${at}`, words: `${label} ${at + 1}` }));
	const wrong = new Set(form.wrong.map(([at]) => at));
	const error = errorAt(drawing, path, ...boxes.map(({ id }) => id));
	const words = { ...wordsOf(drawing, drawable), error };
	return Choices(h, { ...words, many: true }).children(
		boxes.map(({ id, words: name }, at) => {
			drawn.names.set(id, name);
			const attributes = fieldAttributes(h, wrong.has(path) || wrong.has(id) ? words : { name: path });
			return form
				.input(Input(h).key(id), { at, path, plan: { ...plan.item, nullable: false } })
				.attrs({ ...attributes, "aria-label": name, id: h.id(path, at) });
		}),
	);
}
