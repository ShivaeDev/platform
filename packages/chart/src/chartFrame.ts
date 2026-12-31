import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { axisNames } from "#axisNames.ts";
import { ChartBehavior } from "#ChartBehavior.ts";
import type { ChartOptions, Series } from "#ChartOptions.ts";
import { markedRow, swatch } from "#markedRow.ts";
import { type ValueScale, valueScale } from "#valueScale.ts";

const COLORS = 8;

export interface DrawnSeries<S> {
	readonly color: string;
	readonly series: S;
}

export interface Drawing<S> {
	readonly active: number | undefined;
	readonly scale: ValueScale;
	readonly shown: readonly DrawnSeries<S>[];
}

interface Frame<S, C> {
	readonly draw: (drawing: Drawing<S>) => C;
	readonly fit?: boolean | undefined;
	readonly look: string;
	// Every number the axis has to reach.
	readonly reach: (shown: readonly DrawnSeries<S>[]) => readonly number[];
	readonly sideways?: boolean | undefined;
	// Where each row stands, from 0 to 1.
	readonly stops: readonly number[];
}

const grouped = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

function plain(value: number) {
	return grouped.format(value);
}

export function chartFrame<M, Row, S extends Series<Row>, T extends View.Children<M>, C extends View.Children<M>>(
	h: Html.H<M>,
	rows: readonly Row[],
	{ href, key, label, onPick, picked, series, steps, tip, words = plain, x }: ChartOptions<M, Row, S, T>,
	{ draw, fit, look, reach, sideways = false, stops }: Frame<S, C>,
) {
	const all = series.map((each, index) => ({ color: each.color ?? `var(--series-${(index % COLORS) + 1})`, series: each }));
	const several = all.length > 1;
	function heard(row: Row, shown: typeof all) {
		const values = shown.flatMap(({ series: { name, value } }) => {
			const found = value(row) ?? undefined;
			return found === undefined ? [] : [several ? `${name} ${words(found)}` : words(found)];
		});
		return `${x(row)}: ${values.join(", ") || "nothing"}`;
	}
	function pickedAt(index: number) {
		const row = rows[index];
		return row === undefined ? undefined : onPick?.(row);
	}
	function markedAt(index: number | undefined, shown: typeof all) {
		const [at, row] = [stops[index ?? -1], rows[index ?? -1]];
		return at === undefined || row === undefined ? [] : markedRow(h, { at, href: href?.(row), name: x(row), row, shown, sideways, tip, words });
	}
	const kept = picked === undefined ? -1 : rows.indexOf(picked);
	const names = axisNames(h, rows.map(x), stops, sideways);
	const behavior = ChartBehavior(h, {
		key,
		onEmit: { Picked: ({ index }) => pickedAt(index) },
		props: { sideways, stops },
		view: ({ active, box, hidden, plot, root, toggle }) => {
			const shown = all.filter(({ series: { name } }) => !hidden.includes(name));
			const scale = valueScale(reach(shown), { fit, steps });
			const ticks = scale.ticks.map((tick) => h.span.key(`${tick}`).children(words(tick)));
			const lines = scale.ticks.map((tick) => h.i.key(`${tick}`));
			function heardAt(index: number) {
				const row = rows[index];
				return row === undefined ? "" : heard(row, shown);
			}
			function legendButton({ color, series: { name } }: DrawnSeries<S>) {
				const button = h.button.key(name).attrs({ "aria-pressed": hidden.includes(name) ? "false" : "true", type: "button" });
				return toggle(button, name).children(swatch(h, color), name);
			}
			const plotted = plot(h.div.class("chart-plot").attr("aria-label", label), heardAt);
			return root(h.div.class("chart-frame")).children(
				h.div
					.class("chart-side")
					.attr("aria-hidden", "true")
					.children(sideways ? names : ticks.toReversed()),
				box(h.div.class("chart-box")).children(
					h.div.class("chart-grid").attr("aria-hidden", "true").children(lines),
					plotted.children(...draw({ active: active ?? (kept < 0 ? undefined : kept), scale, shown })),
					...markedAt(active, shown),
				),
				h.div
					.class("chart-foot")
					.attr("aria-hidden", "true")
					.children(sideways ? ticks : names),
				several && h.div.class("chart-legend").children(all.map(legendButton)),
			);
		},
	});
	return h.div.class("chart", look).children(behavior);
}
