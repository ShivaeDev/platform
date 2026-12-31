import { Function } from "effect";
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { ChartBehavior } from "#ChartBehavior.ts";
import type { Content } from "#ChartOptions.ts";
import { drawMarkedDots } from "#drawMarkedDots.ts";
import { drawStanding } from "#drawStanding.ts";
import { heard } from "#heard.ts";
import { rowLink, rowTip } from "#markedRow.ts";
import { overview } from "#overview.ts";
import { percent } from "#percent.ts";
import type { readChart } from "#readChart.ts";
import { readingsOf } from "#readings.ts";
import { swatch } from "#swatch.ts";

type Parts = Omit<Component.Headless.Parts<typeof ChartBehavior>, "root">;
interface Asked<M> {
	readonly details?: ((row: object) => Content<M>) | undefined;
	readonly href?: ((row: object) => string | undefined) | undefined;
	readonly label: string;
	readonly long: boolean;
	readonly sideways: boolean;
	readonly zero: boolean;
}

function markedPlace<M>(
	h: Html.H<M>,
	at: number,
	{ bars, rows, sideways }: { readonly bars: boolean; readonly rows: number; readonly sideways: boolean },
) {
	const here = h.i.key("here").attr("aria-hidden", "true");
	if (!bars) {
		return here.class("chart-cross").style({ left: percent(at) });
	}
	const [begin, size] = [percent(at - 0.5 / rows), percent(1 / rows)];
	return here.class("chart-here").style(sideways ? { blockSize: size, insetBlockStart: begin } : { inlineSize: size, insetInlineStart: begin });
}

function legend<M>(h: Html.H<M>, label: string, marks: ReturnType<typeof readChart>["marks"], { hidden, toggle }: Parts) {
	const buttons = marks.map((mark) => {
		const button = h.button.key(mark.key).attrs({ "aria-pressed": hidden.includes(mark.key) ? "false" : "true", type: "button" });
		return toggle(button, mark.key).children(swatch(h, mark), mark.name);
	});
	return h.div
		.class("chart-legend")
		.attrs({ "aria-label": `Shown in ${label}`, role: "group" })
		.children(buttons);
}

export function drawChart<M>(h: Html.H<M>, chart: ReturnType<typeof readChart<M, object>>, { details, href, label, long, sideways, zero }: Asked<M>) {
	const { kept, marks, names, rows, spoken, stops, words } = chart;
	const several = marks.length > 1;
	// Remembered by which marks are put away, so that a move of the pointer draws the marked row alone.
	const standing = Function.memoize((hidden: readonly string[]) => drawStanding(h, chart, { hidden, long, sideways, zero }));

	return (parts: Parts) => {
		const { active, aimed, box, current, hidden, plot } = parts;
		const { bars, drawn, ends, fills, foot, grid, lines, shown, shownLines, side } = standing(hidden);
		const [row, at = 0, name = ""] = [rows[current], stops[current], names[current]];
		const leads = row && href?.(row);
		const tip =
			active === undefined || row === undefined
				? undefined
				: rowTip(h, { at, details: details?.(row), name, readings: readingsOf(current, shown, { to: " – ", words }) });
		const marked = active ?? kept ?? -1;
		const place = stops[marked];
		function say(index: number) {
			const one = rows[index];
			return one === undefined ? "nothing to show" : heard({ details: details?.(one), name: names[index] ?? "", row: index, several, shown, spoken });
		}
		const named = h.div.class("chart-plot").attrs({ "aria-description": overview(names, shown, spoken, sideways), "aria-label": label });
		return [
			side,
			box(h.div.class("chart-box")).children(
				grid,
				plot(named, say).children(
					fills,
					place !== undefined && markedPlace(h, place, { bars: drawn.bars, rows: rows.length, sideways }),
					bars,
					lines,
					drawMarkedDots(h, shownLines, drawn, marked),
				),
				marks.length === 0 && h.p.key("none").class("chart-none").children("No values"),
				leads === undefined ? tip : rowLink(h, { at: aimed ?? at, href: leads, name }, tip),
			),
			ends,
			foot,
			// One that is put away can be brought back, also when the others have left the chart.
			(several || shown.length < marks.length) && legend(h, label, marks, parts),
		];
	};
}
