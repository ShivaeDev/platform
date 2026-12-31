import type { Html } from "effect/ui/html";
import { FLIGHT_MS } from "#client/drawing.ts";
import { linesOf } from "#modules/chalk/marks.ts";

// Each line takes the same time, because the creature crosses the note once for each. A letter that is wiped away keeps its place.
export function letters<M>(h: Html.H<M>, text: string, gone: readonly number[], writingMs: number) {
	const lines = linesOf(text);
	const isGone = new Set(gone);
	function written({ at, words }: (typeof lines)[number], row: number) {
		return [...words].map((letter, index) => {
			const starts = FLIGHT_MS + ((row + index / words.length) / lines.length) * writingMs;
			return h.span
				.key(`${index}`)
				.class(isGone.has(at + index) && "gone")
				.attr("data-at", `${at + index}`)
				.style({ "--starts": `${starts}ms` })
				.children(letter);
		});
	}
	return h.p
		.class("words")
		.attr("aria-label", [...text].filter((_, index) => !isGone.has(index)).join(""))
		.children(lines.map((line, row) => h.span.key(`${row}`).class("line").attr("aria-hidden", "true").children(written(line, row))));
}
