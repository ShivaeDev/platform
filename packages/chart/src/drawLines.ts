import type { Html } from "effect/ui/html";
import { drawDots } from "#drawDots.ts";
import { drawEdges } from "#drawFills.ts";
import { type Drawn, type DrawnLine, drawing, pointOf } from "#drawing.ts";
import { linePath } from "#linePath.ts";
import { tint } from "#tint.ts";

const FEW = 12;
// About as many as stand apart on a phone.
const MANY = 31;

// Dots show which values were measured, where there are few or some are missing.
function dotted({ mark: { kind, look, spans }, runs }: DrawnLine) {
	const every = runs.flat();
	const [first, last] = [every.at(0), every.at(-1)];
	const plain = look.step !== true && look.dashed !== true;
	const whole = first === undefined || last === undefined || last.row - first.row + 1 === every.length;
	if (kind === "dots" || (plain && (spans.length <= FEW || (!whole && spans.length <= MANY)))) {
		return every;
	}
	const alone = runs.flatMap((run) => (run.length === 1 ? run : []));
	return plain && last !== undefined && !alone.includes(last) ? [...alone, last] : alone;
}

function drawPaths<M>(h: Html.H<M>, { mark: { look }, runs }: DrawnLine, drawn: Drawn) {
	const top = pointOf(drawn, "to");
	const joined = runs.map((run) => linePath(run.map(top), look.step));
	const missing = runs.slice(1).map((run, index) => linePath([...(runs[index]?.slice(-1) ?? []), ...run.slice(0, 1)].map(top)));
	return [
		missing.length > 0 && h.path.class("chart-missing").attr("d", missing.join("")),
		h.path.class("chart-line", look.dashed && "chart-dashed").attr("d", joined.join("")),
	];
}

function drawLine<M>(h: Html.H<M>, line: DrawnLine, drawn: Drawn) {
	const { mark } = line;
	const top = pointOf(drawn, "to");
	const growing = mark.spans.flatMap((span, row) => (span !== undefined && mark.unfinished.has(row) ? [top({ ...span, row })] : []));
	return tint(h.g.key(mark.key).class(mark.spans.length > FEW && "chart-crowded"), mark).children(
		mark.kind !== "dots" && drawPaths(h, line, drawn),
		drawDots(h, dotted(line).map(top)),
		drawDots(h, growing, "hollow"),
	);
}

export function drawLines<M>(h: Html.H<M>, lines: readonly DrawnLine[], drawn: Drawn) {
	const lined = lines.filter(({ mark: { kind } }) => kind !== "band");
	const edges = drawEdges(h, lines, drawn);
	return (
		(lined.length > 0 || edges.length > 0)
		&& drawing(h, "lines").children(
			edges,
			lined.map((line) => drawLine(h, line, drawn)),
		)
	);
}
