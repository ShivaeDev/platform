import type { Html } from "effect/ui/html";

interface PaperPlacement {
	readonly height: number;
	readonly rotationDegrees: number;
	readonly width: number;
	readonly x: number;
	readonly y: number;
}

// A blank piece of paper with a shadow, for a note inside an SVG drawing. It is turned around its middle by `rotationDegrees`.
export function paper<M>(h: Html.H<M>, { height, rotationDegrees, width, x, y }: PaperPlacement) {
	const outline = `M${x} ${y}h${width}v${height}h${-width}Z`;
	const shadow = h.path.attrs({ d: outline, opacity: ".35", transform: "translate(2 3)" });
	return h.g
		.attr("transform", `rotate(${rotationDegrees} ${x + width / 2} ${y + height / 2})`)
		.children(shadow, h.path.attrs({ d: outline, fill: "#efe5cb" }));
}
