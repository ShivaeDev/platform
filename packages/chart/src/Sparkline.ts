import type { Html } from "effect/ui/html";
import { amountOf } from "#amount.ts";
import { dotsPath, linePath } from "#linePath.ts";
import { evenStops } from "#rowStops.ts";

// The shape of a few values beside the newest of them. It says nothing to a screen reader, so the page gives the number.
export function Sparkline<M>(h: Html.H<M>, values: readonly (number | null | undefined)[]) {
	const stops = evenStops(values.length);
	const known = values.flatMap((value, index) => {
		const amount = amountOf(value);
		return amount === undefined ? [] : [{ amount, x: stops[index] ?? 0 }];
	});
	const low = known.reduce((least, { amount }) => Math.min(least, amount), Number.POSITIVE_INFINITY);
	const high = known.reduce((most, { amount }) => Math.max(most, amount), Number.NEGATIVE_INFINITY);
	const points = known.map(({ amount, x }) => ({ x, y: high === low ? 0.5 : (amount - low) / (high - low) }));
	return h.svg
		.class("chart-spark")
		.attrs({ "aria-hidden": "true", preserveAspectRatio: "none", viewBox: "0 0 1000 1000" })
		.children(h.path.class("chart-line").attr("d", linePath(points)), h.path.class("chart-dot").attr("d", dotsPath(points.slice(-1))));
}
