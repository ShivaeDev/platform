import type { Html } from "effect/ui/html";
import { FLIGHT_MS } from "#client/drawing.ts";

const LETTERS_A_LINE = 24;

export function linesOf(text: string) {
	const lines: string[] = [];
	for (const word of text.split(/\s+/u)) {
		const last = lines.at(-1);
		if (last === undefined || last.length + word.length >= LETTERS_A_LINE) {
			lines.push(word);
		} else {
			lines[lines.length - 1] = `${last} ${word}`;
		}
	}
	return lines;
}

// Each line takes the same time, because the creature crosses the note once for each.
export function letters<M>(h: Html.H<M>, text: string, writingMs: number) {
	const lines = linesOf(text);
	function written(line: string, row: number) {
		return [...line].map((letter, index) => {
			const starts = FLIGHT_MS + ((row + index / line.length) / lines.length) * writingMs;
			return h.span
				.key(`${index}`)
				.style({ "--starts": `${starts}ms` })
				.children(letter);
		});
	}
	return h.p
		.class("words")
		.attr("aria-label", text)
		.children(lines.map((line, row) => h.span.key(`${row}`).class("line").attr("aria-hidden", "true").children(written(line, row))));
}
