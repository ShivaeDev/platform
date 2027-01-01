import type { Html } from "effect/ui/html";

const LETTER_WIDTH_PER_FONT_SIZE = 0.6;
const MIN_FONT_SIZE = 10;

interface TextSpace {
	readonly maxFontSize: number;
	readonly maxWidth: number;
}

// A line of SVG text that stays within `maxWidth`, in the units of its drawing. `maxFontSize` is its font size. Long text gets a smaller one, and is
// cut off when it is too long even for the smallest. The width is an estimate from the number of letters.
export function fittedText<M>(h: Html.H<M>, text: string, { maxWidth, maxFontSize }: TextSpace) {
	const fontSizeThatFits = maxWidth / (text.length * LETTER_WIDTH_PER_FONT_SIZE);
	const fontSize = Math.max(MIN_FONT_SIZE, Math.min(maxFontSize, fontSizeThatFits));
	const maxLetters = Math.floor(maxWidth / (MIN_FONT_SIZE * LETTER_WIDTH_PER_FONT_SIZE));
	const shownText = text.length > maxLetters ? `${text.slice(0, maxLetters - 1).trimEnd()}…` : text;
	return h.svgText.attr("font-size", `${Math.round(fontSize * 10) / 10}`).children(shownText);
}
