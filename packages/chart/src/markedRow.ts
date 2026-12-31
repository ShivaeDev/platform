import type { Html } from "effect/ui/html";
import type { Content } from "#ChartOptions.ts";
import { percent } from "#percent.ts";
import type { readingsOf } from "#readings.ts";
import { swatch } from "#swatch.ts";
import { linesOf } from "#textOf.ts";

interface Tip<T> {
	readonly at: number;
	readonly details: T | undefined;
	readonly name: string;
	readonly readings: ReturnType<typeof readingsOf>;
}
interface Link {
	readonly at: number;
	readonly href: string;
	readonly name: string;
}

export function rowTip<M, T extends Content<M>>(h: Html.H<M>, { at, details, name, readings }: Tip<T>) {
	return h.div
		.key("tip")
		.class("chart-tip")
		.attrs({ "aria-hidden": "true", "data-before": at > 0.5 ? "" : undefined })
		.style({ "--at": percent(at) })
		.children(
			h.div.class("chart-tip-name").children(name),
			readings.length === 0 && h.div.key("none").children("no value"),
			readings.map(({ mark, words }) => h.div.class("chart-tip-line").key(mark.key).children(swatch(h, mark), h.b(words), h.span(mark.name))),
			details !== undefined && h.div.key("details").children(linesOf(details).map((line, index) => h.div.key(`${index}`).children(line))),
		);
}

// There before anybody marks a row, and still there when the mark goes, so that focus on it is never lost.
// A mouse clicks the row. A finger is wider than a row, so it taps the tip, which is a part of the link.
export function rowLink<M, T extends ReturnType<typeof rowTip<M, Content<M>>> | undefined>(h: Html.H<M>, { at, href, name }: Link, tip: T) {
	return h.a
		.key("link")
		.class("chart-link")
		.attrs({ "aria-label": name, "data-marked": tip === undefined ? undefined : "", href })
		.children(h.span.class("chart-strip").style({ "--at": percent(at) }), tip);
}
