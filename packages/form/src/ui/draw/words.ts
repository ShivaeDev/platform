import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { mayBeBlank } from "#ui/schema/mayBeBlank.ts";
import { saysUnit } from "#ui/schema/wordsFrom.ts";

export function errorAt({ drawn, form }: Drawing, ...paths: readonly string[]): string | undefined {
	const wrong = form.wrong.filter(([path]) => paths.includes(path));
	for (const [path] of wrong) {
		drawn.said.add(path);
	}
	return wrong.length === 0 ? undefined : [...new Set(wrong.map(([, words]) => words))].join(". ");
}

export function titled({ label, plan }: Drawable): string {
	const text = plan.kind === "list" ? plan.item : plan;
	const unit = "unit" in text && text.unit !== undefined && !saysUnit(label, text.unit) ? text.unit : undefined;
	const more = [unit, mayBeBlank(plan) ? "optional" : undefined].filter((word) => word !== undefined);
	return more.length > 0 ? `${label} (${more.join(", ")})` : label;
}

// Among many rows, or beside another group of the same questions, "City" alone would not say which one is meant.
export function inside({ row }: Drawing, label: string): string {
	return row === undefined ? label : `${row}, ${label}`;
}

export function wordsOf(drawing: Drawing, { options: { hint, label }, path }: Drawable) {
	return { error: errorAt(drawing, path), hint, label, quiet: true };
}

// "Ingredient" inside a sentence. "FAQ entry" stays.
export function inSentence(words: string): string {
	return words.replace(/^\p{Lu}(?!\p{Lu})/u, (letter) => letter.toLowerCase());
}
