import type { Html } from "effect/ui/html";
import { dotsPath, type Point } from "#linePath.ts";

// A value that still grows is a hollow dot.
export function drawDots<M>(h: Html.H<M>, points: readonly Point[], look: "full" | "hollow" = "full") {
	if (points.length === 0) {
		return [];
	}
	const layers = look === "full" ? ["chart-ring", "chart-dot"] : ["chart-ring", "chart-dot", "chart-hole"];
	return layers.map((layer) => h.path.class(layer).attr("d", dotsPath(points)));
}
