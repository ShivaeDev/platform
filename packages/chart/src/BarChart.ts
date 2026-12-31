import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { ChartOptions, Series } from "#ChartOptions.ts";
import { chartFrame } from "#chartFrame.ts";
import { percent } from "#percent.ts";
import { bandStops } from "#rowStops.ts";
import { type Span, stacked } from "#stacked.ts";

export interface BarChartOptions<M, Row, T> extends ChartOptions<M, Row, Series<Row>, T> {
	readonly sideways?: boolean | undefined;
	readonly stacked?: boolean | undefined;
	// Where the bars of a row begin when not at zero, such as a job on the timeline of its run.
	readonly start?: ((row: Row) => number) | undefined;
}

export function BarChart<M, Row, const T extends View.Children<M> = []>(
	h: Html.H<M>,
	rows: readonly Row[],
	{ sideways = false, stacked: onTop = false, start, ...options }: BarChartOptions<M, NoInfer<Row>, T>,
) {
	function spans(series: readonly Series<Row>[]) {
		return onTop ? stacked(rows, series, start) : series.flatMap((each) => stacked(rows, [each], start));
	}
	const chart = chartFrame(h, rows, options, {
		draw: ({ active, scale, shown }) => {
			const drawn = spans(shown.map(({ series }) => series));
			function bar({ from, to }: Span, color: string, name: string) {
				const [low, high] = [scale.at(Math.min(from, to)), scale.at(Math.max(from, to))];
				const [begin, size] = [percent(low), percent(high - low)];
				return h.i
					.class("chart-bar")
					.key(name)
					.attr("data-below", to < from ? "" : undefined)
					.style({
						background: color,
						...(sideways ? { "inline-size": size, "inset-inline-start": begin } : { "block-size": size, "inset-block-end": begin }),
					});
			}
			function barsOf(row: number) {
				return shown.map(({ color, series: { name } }, index) => {
					const span = drawn[index]?.[row];
					const drawnBar = span !== undefined && span.from !== span.to && bar(span, color, name);
					return onTop ? drawnBar : h.div.key(name).children(drawnBar);
				});
			}
			function band(row: number) {
				const marked = h.div.key(`${row}`).attr("data-active", row === active ? "" : undefined);
				return marked.children(barsOf(row));
			}
			const bars = h.div.class("chart-bars", onTop && "chart-stacked").attr("aria-hidden", "true");
			return [bars.children(rows.map((_, row) => band(row)))];
		},
		look: sideways ? "chart-sideways" : "chart-upright",
		reach: (shown) => spans(shown.map(({ series }) => series)).flatMap((each) => each.map(({ to }) => to)),
		sideways,
		stops: bandStops(rows.length),
	});
	return sideways ? chart.style({ "--rows": `${rows.length}` }) : chart;
}
