import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { mayBeBlank } from "#ui/schema/mayBeBlank.ts";

export function errorAt({ drawn, form }: Drawing, ...paths: readonly string[]): string | undefined {
	const wrong = form.wrong.filter(([path]) => paths.includes(path));
	for (const [path] of wrong) {
		drawn.said.add(path);
	}
	return wrong.length === 0 ? undefined : [...new Set(wrong.map(([, words]) => words))].join(". ");
}

function titled({ label, plan }: Drawable): string {
	const text = plan.kind === "list" ? plan.item : plan;
	const more = ["unit" in text ? text.unit : undefined, mayBeBlank(plan) ? "optional" : undefined].filter((word) => word !== undefined);
	return more.length > 0 ? `${label} (${more.join(", ")})` : label;
}

// The label, hint and error of a field, for the kit to draw.
export function wordsOf(drawing: Drawing, drawable: Drawable) {
	const { options, path } = drawable;
	return { error: errorAt(drawing, path), hint: options.hint, label: titled(drawable), labelHidden: options.label === "hidden", name: path };
}
