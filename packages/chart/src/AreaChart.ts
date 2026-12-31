import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { ChartOptions, Series } from "#ChartOptions.ts";
import { chartFrame } from "#chartFrame.ts";
import { drawLines } from "#drawLines.ts";
import { evenStops, placedStops } from "#rowStops.ts";
import { type Span, stacked } from "#stacked.ts";

export interface AreaChartOptions<M, Row, T> extends ChartOptions<M, Row, Series<Row>, T> {
	readonly at?: ((row: Row) => number) | undefined;
	readonly stacked?: boolean | undefined;
}

export function AreaChart<M, Row, const T extends View.Children<M> = []>(
	h: Html.H<M>,
	rows: readonly Row[],
	{ at, stacked: onTop = false, ...options }: AreaChartOptions<M, NoInfer<Row>, T>,
) {
	const stops = at === undefined ? evenStops(rows.length) : placedStops(rows.map(at));
	function spans(series: readonly Series<Row>[]) {
		return onTop ? stacked(rows, series) : series.flatMap((each) => stacked(rows, [each]));
	}
	return chartFrame(h, rows, options, {
		draw: ({ active, scale, shown }) => {
			const drawn = spans(shown.map(({ series }) => series));
			const lines = shown.map(({ color, series: { name, value } }, index) => {
				function edge(end: keyof Span) {
					return (drawn[index] ?? []).map((span, place) => {
						const row = rows[place];
						const known = onTop || (row !== undefined && typeof value(row) === "number");
						return known ? { x: stops[place] ?? 0, y: scale.at(span[end]) } : undefined;
					});
				}
				return { color, floor: edge("from"), look: {}, name, points: edge("to") };
			});
			return [drawLines(h, lines, { active, cross: stops[active ?? -1] })];
		},
		look: "chart-areas",
		reach: (shown) => spans(shown.map(({ series }) => series)).flatMap((each) => each.map(({ to }) => to)),
		stops,
	});
}
