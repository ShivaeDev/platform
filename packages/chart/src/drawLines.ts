import type { Html } from "effect/ui/html";
import { areaPath, type Curve, dotsPath, linePath, type Point, unit } from "#linePath.ts";

export interface LineLook {
	readonly curve?: Curve | undefined;
	readonly dashed?: boolean | undefined;
	readonly points?: "both" | "none" | "only" | undefined;
}

export interface DrawnLine {
	readonly color: string;
	// Fills what lies between the line and this one below it.
	readonly floor?: readonly (Point | undefined)[] | undefined;
	readonly look: LineLook;
	readonly name: string;
	// A row without a value has no point, and the line goes on to the next.
	readonly points: readonly (Point | undefined)[];
}

function present(points: readonly (Point | undefined)[]) {
	return points.filter((point) => point !== undefined);
}

function marked({ look, points }: DrawnLine, active: number | undefined) {
	if (look.points === "none") {
		return [];
	}
	const known = present(points);
	const own = look.points === undefined ? known.slice(-1) : known;
	return [...own, ...present([points[active ?? -1]])];
}

export function drawLines<M>(
	h: Html.H<M>,
	lines: readonly DrawnLine[],
	{ active, cross }: { readonly active: number | undefined; readonly cross: number | undefined },
) {
	return h.svg
		.class("chart-drawing")
		.attrs({ "aria-hidden": "true", preserveAspectRatio: "none", viewBox: "0 0 1000 1000" })
		.children(
			cross !== undefined && h.path.class("chart-cross").attr("d", `M${unit(cross)},0V1000`),
			lines.map((line) => {
				const dots = dotsPath(marked(line, active));
				return h.g
					.key(line.name)
					.style({ color: line.color })
					.children(
						line.floor && h.path.class("chart-fill").attr("d", areaPath(present(line.points), present(line.floor), line.look.curve)),
						line.look.points !== "only"
							&& line.look.points !== "none"
							&& h.path.class("chart-line", line.look.dashed && "chart-dashed").attr("d", linePath(present(line.points), line.look.curve)),
						h.path.class("chart-ring").attr("d", dots),
						h.path.class("chart-dot").attr("d", dots),
					);
			}),
		);
}
