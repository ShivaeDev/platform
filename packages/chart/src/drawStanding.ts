import { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { apart } from "#apart.ts";
import { axisNames } from "#axisNames.ts";
import { drawBars } from "#drawBars.ts";
import { drawFills } from "#drawFills.ts";
import { drawLines } from "#drawLines.ts";
import type { readChart } from "#readChart.ts";
import { sizeOf } from "#readings.ts";
import { valueScale } from "#valueScale.ts";

interface Standing {
	readonly hidden: readonly string[];
	readonly long: boolean;
	readonly sideways: boolean;
	readonly zero: boolean;
}

function beside<M>(h: Html.H<M>, look: string, words: readonly (string | undefined)[]) {
	const spans = words.map((each, index) => h.span.key(`${index}`).children(each));
	return View.toNode(h.div.class(look).attr("aria-hidden", "true").children(spans));
}

// All that stays while a person points at one row after another. Each part is a finished node, because Effect UI leaves the same node alone.
export function drawStanding<M>(h: Html.H<M>, chart: ReturnType<typeof readChart>, { hidden, long, sideways, zero }: Standing) {
	const { names, shared, stops, time, words } = chart;
	const shown = chart.marks.filter((mark) => !hidden.includes(mark.key));
	const lines = chart.lines.filter(({ mark }) => !hidden.includes(mark.key));
	const bars = shown.filter(({ kind }) => kind === "bar");
	const fromZero = shown.some(({ kind }) => kind === "area" || kind === "bar");
	const reached = shown.flatMap(({ spans }) => spans.flatMap((span) => (span === undefined ? [] : [span.from, span.to])));
	const scale = valueScale(reached, { time, words, zero: zero || fromZero });
	// Without a value there is nothing to measure, and an axis would make a scale up.
	const ticks = reached.length === 0 ? [] : scale.ticks;
	const numbers = ticks.map(words);
	const below = sideways
		? axisNames(h, numbers, ticks.map(scale.at), { beside: long ? [] : names, end: "first" })
		: axisNames(h, names, stops, { beside: numbers, end: "last", once: bars.length === 0 });
	const drawn = { bars: bars.length > 0, scale, stops };
	const [only, another] = bars;
	const lined = (ticks.length === 0 ? [0] : ticks).map((tick) => h.i.key(`${tick}`));
	return {
		bars: View.children([drawBars(h, bars, { keys: bars.length === 0 ? [] : apart(names), scale, shared, sideways })]),
		drawn,
		ends:
			sideways
			&& only !== undefined
			&& another === undefined
			&& beside(
				h,
				"chart-ends",
				only.spans.map((span) => span && words(sizeOf("bar", span))),
			),
		fills: View.children([drawFills(h, lines, drawn)]),
		foot: View.toNode(h.div.class("chart-foot").attr("aria-hidden", "true").children(below)),
		grid: View.toNode(h.div.class("chart-grid").attr("aria-hidden", "true").children(lined)),
		lines: View.children([drawLines(h, lines, drawn)]),
		shown,
		shownLines: lines,
		side: beside(h, "chart-side", sideways ? names : numbers.toReversed()),
	};
}
