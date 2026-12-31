import type { Html } from "effect/ui/html";
import type { Timing } from "#client/drawing.ts";
import { linesOf } from "#client/linesOf.ts";
import type { Box } from "#client/placeOnSheet.ts";
import type { Rub } from "#client/rubsOn.ts";
import { worn } from "#client/worn.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

const LINE = 102;
const BASE = 78;

// Hundredths of an em. The width only has to be enough for the widest letters.
function boxOf(lines: readonly string[]): Box {
	return { height: lines.length * LINE, left: 0, top: 0, width: 20 + 70 * Math.max(...lines.map(({ length }) => length)) };
}

// Each line takes the same time, because the creature crosses the note once for each.
export function letters<M>(
	h: Html.H<M>,
	note: typeof Chalk.Type,
	wear: { readonly openedAt: number; readonly rubs: readonly Rub[] },
	{ starts, writingMs }: Timing,
) {
	const lines = linesOf(note.text ?? "");
	const box = boxOf(lines);
	const { chalk, mask } = worn(h, note, { box, ...wear });
	const written = lines.map((line, row) =>
		h.svgText
			.key(`${row}`)
			.attrs({ x: "0", y: `${row * LINE + BASE}` })
			.children(
				[...line].map((letter, index) =>
					h.tspan
						.key(`${index}`)
						.style({ "--starts": `${starts + ((row + index / line.length) / lines.length) * writingMs}ms` })
						.children(letter),
				),
			),
	);
	return h.svg
		.class("words")
		.attrs({ "aria-label": note.text ?? "", role: "img", viewBox: `0 0 ${box.width} ${box.height}` })
		.style({ inlineSize: `${box.width / 100}em` })
		.children(mask, chalk.children(written));
}
