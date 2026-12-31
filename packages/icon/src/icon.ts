import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

type Shape = readonly [tag: "circle" | "ellipse" | "line" | "path" | "polyline" | "rect", attributes: Readonly<Record<string, string>>];

const LOOK = {
	// The words beside an icon already say what it means, so a screen reader passes over it.
	"aria-hidden": "true",
	fill: "none",
	height: "24",
	stroke: "currentColor",
	"stroke-linecap": "round",
	"stroke-linejoin": "round",
	"stroke-width": "2",
	viewBox: "0 0 24 24",
	width: "24",
} as const;

export function icon(shapes: readonly Shape[]) {
	return <M>(h: Html.H<M>) => h.svg.attrs(LOOK).children(shapes.map(([tag, attributes]): View.Content<M> => h[tag].attrs(attributes)));
}
