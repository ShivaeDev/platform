import type { Html } from "effect/ui/html";
import type { WritingTiming } from "#client/lineAnimation.ts";
import type { Box } from "#client/placeOnSheet.ts";
import { wiperMask } from "#client/wiperMask.ts";
import type { ShownWiperPath } from "#client/wiperPathsByNote.ts";
import { wrapText } from "#client/wrapText.ts";
import type { PublicNote } from "#modules/chalk/shapes.ts";

// The SVG has 100 units to an em, so these are hundredths of an em. A letter gets the width of the widest ones, because nothing may be cut off.
const LINE_HEIGHT = 102;
const FIRST_BASELINE = 78;
const MAX_LETTER_WIDTH = 70;
const EXTRA_WIDTH = 20;

function textBox(lines: readonly string[]): Box {
	const letterCount = Math.max(...lines.map((line) => line.length));
	return { height: lines.length * LINE_HEIGHT, left: 0, top: 0, width: EXTRA_WIDTH + MAX_LETTER_WIDTH * letterCount };
}

// The text of a note as chalk on the board. Each letter has its own start time, so the text appears as if it were written. Every line of text takes
// equally long, because the creature that writes it crosses the note once per line. What the wiper took is masked out.
export function chalkLetters<M>(
	h: Html.H<M>,
	note: typeof PublicNote.Type,
	wiping: { readonly openedAtMs: number; readonly wiperPaths: readonly ShownWiperPath[] },
	{ startDelayMs, writingMs }: WritingTiming,
) {
	const text = note.text ?? "";
	const lines = wrapText(text);
	const box = textBox(lines);
	const { chalk, mask } = wiperMask(h, note, { box, ...wiping });
	function letterStartMs(row: number, fractionOfLine: number) {
		return startDelayMs + ((row + fractionOfLine) / lines.length) * writingMs;
	}
	const rows = lines.map((line, row) =>
		h.svgText
			.key(`${row}`)
			.attrs({ x: "0", y: `${row * LINE_HEIGHT + FIRST_BASELINE}` })
			.children(
				[...line].map((letter, index) =>
					h.tspan
						.key(`${index}`)
						.style({ "--letter-start": `${letterStartMs(row, index / line.length)}ms` })
						.children(letter),
				),
			),
	);
	return h.svg
		.class("chalk-letters")
		.attrs({ "aria-label": text, role: "img", viewBox: `0 0 ${box.width} ${box.height}` })
		.style({ inlineSize: `${box.width / 100}em` })
		.children(mask, chalk.children(rows));
}
