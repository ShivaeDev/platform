import { Group } from "@shivaedev/kit/Group.ts";
import { InputBox } from "@shivaedev/kit/InputBox.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { errorAt, titled, wordsOf } from "#ui/draw/words.ts";
import type { Common, ListPlan } from "#ui/schema/Plan.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";

export function momentField(drawing: Drawing, drawable: Drawable) {
	const { form, h } = drawing;
	const {
		label,
		options: { zone = "UTC" },
		path,
	} = drawable;
	return Group(h, titled(drawable), wordsOf(drawing, drawable), ({ id: _, ...attributes }) =>
		(["date", "time"] as const).map((part) =>
			form.moment(InputBox(h).key(part), path, part, zone).attrs({ ...attributes, "aria-label": `${label}, ${part}` }),
		),
	);
}

// One box for each item and an empty one for the next.
export function listField(drawing: Drawing, drawable: Drawable, plan: Common & ListPlan) {
	const { drawn, form, h } = drawing;
	const { label, path } = drawable;
	const filled = itemsIn(form.draftAt(path)).findLastIndex((box) => String(box).trim() !== "") + 1;
	const boxes = Array.from({ length: Math.min(filled + 1, plan.most) }, (_, at) => ({ id: `${path}.${at}`, words: `${label} ${at + 1}` }));
	drawn.reads.set(path, (value) => itemsIn(value).map(String).join("\n"));
	const wrong = new Set(form.wrong.map(([at]) => at));
	const error = errorAt(drawing, path, ...boxes.map(({ id }) => id));
	return Group(h, titled(drawable), { ...wordsOf(drawing, drawable), error }, ({ id: _, ...attributes }) =>
		boxes.map(({ id, words: name }, at) => {
			drawn.names.set(id, name);
			return form
				.input(
					InputBox(h)
						.class("inputmode" in plan.item.attrs ? "" : "kit-form-line")
						.key(id),
					{ at, path, plan: { ...plan.item, nullable: false } },
				)
				.attrs({ ...(wrong.has(path) || wrong.has(id) ? attributes : {}), "aria-label": name });
		}),
	);
}
