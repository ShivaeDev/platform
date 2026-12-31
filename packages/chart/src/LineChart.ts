import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { ChartOptions, Series } from "#ChartOptions.ts";
import { chartFrame } from "#chartFrame.ts";
import { drawLines, type LineLook } from "#drawLines.ts";
import { evenStops, placedStops } from "#rowStops.ts";

export interface LineSeries<Row> extends Series<Row>, Pick<LineLook, "dashed"> {
	// Makes the series a band from here up to its value, such as what is usual.
	readonly low?: ((row: Row) => number | null | undefined) | undefined;
}

export interface LineChartOptions<M, Row, T> extends ChartOptions<M, Row, LineSeries<Row>, T>, Pick<LineLook, "curve"> {
	readonly at?: ((row: Row) => number) | undefined;
	readonly fit?: boolean | undefined;
	readonly points?: "both" | "only" | undefined;
}

export function LineChart<M, Row, const T extends View.Children<M> = []>(
	h: Html.H<M>,
	rows: readonly Row[],
	{ at, curve, fit, points, ...options }: LineChartOptions<M, NoInfer<Row>, T>,
) {
	const stops = at === undefined ? evenStops(rows.length) : placedStops(rows.map(at));
	return chartFrame(h, rows, options, {
		draw: ({ active, scale, shown }) => {
			function pointsOf(value: LineSeries<Row>["value"]) {
				return rows.map((row, index) => {
					const found = value(row) ?? undefined;
					return found === undefined ? undefined : { x: stops[index] ?? 0, y: scale.at(found) };
				});
			}
			return [
				drawLines(
					h,
					shown.map(({ color, series: { dashed, low, name, value } }) => ({
						color,
						floor: low && pointsOf(low),
						look: { curve, dashed, points: low === undefined ? points : "none" },
						name,
						points: pointsOf(value),
					})),
					{ active, cross: stops[active ?? -1] },
				),
			];
		},
		fit,
		look: "chart-lines",
		reach: (shown) =>
			shown.flatMap(({ series: { low, value } }) => rows.flatMap((row) => [value(row), low?.(row)].filter((each) => typeof each === "number"))),
		stops,
	});
}
