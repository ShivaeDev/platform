import type { Html } from "effect/ui/html";
import { type Drawn, type DrawnLine, drawing, pointOf } from "#drawing.ts";
import { areaPath, linePath } from "#linePath.ts";
import type { Reached } from "#lineRuns.ts";
import type { ReadMark } from "#readMarks.ts";
import { tint } from "#tint.ts";

// A band beside bars, or of one row, reaches halfway to the next rows. From middle to middle it would be too narrow or nothing.
function reachOf({ kind }: ReadMark, run: readonly Reached[], drawn: Drawn, end: "from" | "to") {
	const points = run.map(pointOf(drawn, end));
	const [first, last] = [run[0], run.at(-1)];
	if (kind !== "band" || first === undefined || last === undefined || (!drawn.bars && run.length > 1)) {
		return points;
	}
	const { scale, stops } = drawn;
	const [begins, stands] = [stops[first.row] ?? 0, stops[last.row] ?? 1];
	const [before, after] = [stops[first.row - 1] ?? -begins, stops[last.row + 1] ?? 2 - stands];
	return [{ x: (before + begins) / 2, y: scale.at(first[end]) }, ...points, { x: (stands + after) / 2, y: scale.at(last[end]) }];
}

export function drawFills<M>(h: Html.H<M>, lines: readonly DrawnLine[], drawn: Drawn) {
	const filled = lines.filter(({ mark: { kind } }) => kind === "area" || kind === "band");
	const paths = filled.map(({ mark, runs }) => {
		const areas = runs.map((run) => areaPath(reachOf(mark, run, drawn, "to"), reachOf(mark, run, drawn, "from")));
		return tint(h.path.key(mark.key).class("chart-fill"), mark).attr("d", areas.join(""));
	});
	return paths.length > 0 && drawing(h, "fills").children(paths);
}

// Bars cover a band, so its edges run over them: a person sees which bars reach it.
export function drawEdges<M>(h: Html.H<M>, lines: readonly DrawnLine[], drawn: Drawn) {
	const bands = drawn.bars ? lines.filter(({ mark: { kind } }) => kind === "band") : [];
	return bands.map(({ mark, runs }) => {
		const edges = runs.flatMap((run) => (["from", "to"] as const).map((end) => linePath(reachOf(mark, run, drawn, end))));
		return tint(h.path.key(mark.key).class("chart-edge"), mark).attr("d", edges.join(""));
	});
}
