import type { Strokes } from "#modules/chalk/shapes.ts";

const LETTERS_A_LINE = 24;

export interface Marks {
	readonly gone: readonly number[];
	readonly strokes: typeof Strokes.Type | null;
	readonly text: string | null;
}

export function linesOf(text: string) {
	const lines: { readonly at: number; readonly words: string }[] = [];
	let at = 0;
	for (const word of text.split(/\s+/u)) {
		const last = lines.at(-1);
		if (last === undefined || last.words.length + word.length >= LETTERS_A_LINE) {
			lines.push({ at, words: word });
		} else {
			lines[lines.length - 1] = { at: last.at, words: `${last.words} ${word}` };
		}
		at += word.length + 1;
	}
	return lines;
}

// A drawing is gone once no two points next to each other are left, and a text once only its spaces are.
export function isWipedAway({ gone, strokes, text }: Marks) {
	const isGone = new Set(gone);
	if (strokes !== null) {
		return strokes.flat().every((_, index) => index === 0 || isGone.has(index) || isGone.has(index - 1));
	}
	return linesOf(text ?? "").every(({ at, words }) => [...words].every((letter, index) => letter === " " || isGone.has(at + index)));
}

export function allOf({ strokes, text }: Omit<Marks, "gone">) {
	const { length } = strokes === null ? (text ?? "") : strokes.flat();
	return Array.from({ length }, (_, index) => index);
}
