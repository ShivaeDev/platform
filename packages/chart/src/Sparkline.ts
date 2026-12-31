import type { Html } from "effect/ui/html";
import { type Curve, dotsPath, linePath } from "#linePath.ts";
import { evenStops } from "#rowStops.ts";

// The shape of a few values beside the newest of them. It says nothing to a screen reader, so the page gives the number.
export function Sparkline<M>(h: Html.H<M>, values: readonly number[], curve?: Curve) {
	const [low, high] = [Math.min(...values), Math.max(...values)];
	const stops = evenStops(values.length);
	const points = values.map((value, index) => ({ x: stops[index] ?? 0, y: high === low ? 0.5 : (value - low) / (high - low) }));
	return h.svg
		.class("chart-spark")
		.attrs({ "aria-hidden": "true", preserveAspectRatio: "none", viewBox: "0 0 1000 1000" })
		.children(h.path.class("chart-line").attr("d", linePath(points, curve)), h.path.class("chart-dot").attr("d", dotsPath(points.slice(-1))));
}
