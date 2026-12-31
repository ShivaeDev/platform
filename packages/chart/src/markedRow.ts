import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Series } from "#ChartOptions.ts";
import { percent } from "#percent.ts";

interface MarkedRow<Row, T> {
	readonly at: number;
	readonly href: string | undefined;
	readonly name: string;
	readonly row: Row;
	readonly shown: readonly { readonly color: string; readonly series: Series<Row> }[];
	readonly sideways: boolean;
	readonly tip: ((row: Row) => T) | undefined;
	readonly words: (value: number) => string;
}

export function swatch<M>(h: Html.H<M>, color: string) {
	return h.span.class("chart-swatch").style({ background: color });
}

function valuesOf<M, Row, T>(h: Html.H<M>, { name, row, shown, words }: MarkedRow<Row, T>) {
	return [
		h.div.class("chart-tip-name").children(name),
		...shown.map(({ color, series }) => {
			const found = series.value(row) ?? undefined;
			return found !== undefined && h.div.class("chart-tip-line").children(swatch(h, color), h.b(words(found)), h.span(series.name));
		}),
	];
}

export function markedRow<M, Row, T extends View.Children<M>>(h: Html.H<M>, marked: MarkedRow<Row, T>) {
	const { at, href, name, row, sideways, tip } = marked;
	const place = sideways ? { top: percent(at) } : { left: percent(at) };
	return [
		href !== undefined && h.a.key("link").class("chart-link").style(place).attrs({ "aria-label": name, href }),
		h.div
			.key("tip")
			.class("chart-tip")
			.attrs({ "aria-hidden": "true", "data-before": at > 0.5 ? "" : undefined })
			.style(place)
			.children(tip === undefined ? valuesOf(h, marked) : tip(row)),
	];
}
