import type { Html } from "effect/ui/html";
import { percent } from "#percent.ts";
import type { ReadMark } from "#readMarks.ts";
import { ends } from "#sharePlace.ts";
import { tint } from "#tint.ts";
import type { ValueScale } from "#valueScale.ts";

interface Drawn {
	// One for each row, which a bar keeps when others come and go.
	readonly keys: readonly string[];
	readonly scale: ValueScale;
	readonly shared: boolean;
	readonly sideways: boolean;
}

export function drawBars<M>(h: Html.H<M>, bars: readonly ReadMark[], { keys, scale, shared, sideways }: Drawn) {
	function bar(mark: ReadMark, row: number) {
		const span = mark.spans[row];
		// Nothing done is a value, and nothing measured is not. A job that never waited has no wait to show.
		const none = span?.from === 0 && span.to === 0;
		if (span === undefined || (span.from === span.to && !none)) {
			return false;
		}
		const [low, high] = ends(span).map(scale.at);
		const [begin, size] = [percent(low ?? 0), percent((high ?? 0) - (low ?? 0))];
		const drawn = h.i
			.class("chart-bar", none && "chart-zero")
			.key(mark.key)
			.attrs({ "data-below": span.to < span.from ? "" : undefined, "data-unfinished": mark.unfinished.has(row) ? "" : undefined });
		return tint(drawn, mark, sideways ? { inlineSize: size, insetInlineStart: begin } : { blockSize: size, insetBlockEnd: begin });
	}
	function share(key: string, row: number) {
		return h.div.key(key).children(bars.map((each) => (shared ? bar(each, row) : h.div.key(each.key).children(bar(each, row)))));
	}
	return (
		bars.length > 0
		&& h.div
			.key("bars")
			.class("chart-bars", shared && "chart-stacked")
			.attr("aria-hidden", "true")
			.children(keys.map(share))
	);
}
