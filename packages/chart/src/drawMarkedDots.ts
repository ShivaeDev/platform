import type { Html } from "effect/ui/html";
import { drawDots } from "#drawDots.ts";
import { type Drawn, type DrawnLine, drawing, pointOf } from "#drawing.ts";
import { tint } from "#tint.ts";

// The dots of the marked row, above every line.
export function drawMarkedDots<M>(h: Html.H<M>, lines: readonly DrawnLine[], drawn: Drawn, row: number) {
	const dots = lines.flatMap(({ mark }) => {
		const span = mark.kind === "band" ? undefined : mark.spans[row];
		if (span === undefined) {
			return [];
		}
		const point = pointOf(drawn, "to")({ ...span, row });
		return tint(h.g.key(mark.key), mark).children(drawDots(h, [point], mark.unfinished.has(row) ? "hollow" : "full"));
	});
	return dots.length > 0 && drawing(h, "dots").children(dots);
}
