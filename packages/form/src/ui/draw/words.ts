import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { mayBeBlank } from "#ui/schema/mayBeBlank.ts";

export function errorAt({ drawn, form }: Drawing, ...paths: readonly string[]): string | undefined {
	const wrong = form.wrong.filter(([path]) => paths.includes(path));
	for (const [path] of wrong) {
		drawn.said.add(path);
	}
	return wrong.length === 0 ? undefined : [...new Set(wrong.map(([, words]) => words))].join(". ");
}

// Whoever only reads has nothing to leave out, and a table says it once for all its keys.
export function titled({ entry, readOnly }: Drawing, { label, path, plan }: Drawable): string {
	const text = plan.kind === "list" ? plan.item : plan;
	const more = ["unit" in text ? text.unit : undefined, mayBeBlank(plan) && !readOnly && path !== entry ? "optional" : undefined].filter(
		(word) => word !== undefined,
	);
	return more.length > 0 ? `${label} (${more.join(", ")})` : label;
}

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
