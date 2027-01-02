import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { mayBeBlank } from "#ui/schema/mayBeBlank.ts";

export function errorAt({ drawn, form }: Drawing, ...paths: readonly string[]): string | undefined {
	const wrong = form.wrong.filter(([path]) => paths.includes(path));
	for (const [path] of wrong) {
		drawn.said.add(path);
	}
	return wrong.length === 0 ? undefined : [...new Set(wrong.map(([, words]) => words))].join(". ");
}

export function titled({ label, options, plan }: Drawable): string {
	const text = plan.kind === "list" ? plan.item : plan;
	const more = [options.unit ?? ("unit" in text ? text.unit : undefined), mayBeBlank(plan) ? "optional" : undefined].filter(
		(word) => word !== undefined,
	);
	return more.length > 0 ? `${label} (${more.join(", ")})` : label;
}

// What the kit draws around a control: its hint, its error, and whether its label is only heard. `spoken` says the error.
export function wordsOf(drawing: Drawing, { options: { hint, label }, path }: Drawable) {
	return { error: errorAt(drawing, path), hint, label, quiet: true };
}
