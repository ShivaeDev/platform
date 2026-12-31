import type { Html } from "effect/ui/html";

interface Sheet {
	readonly height: number;
	readonly turn: number;
	readonly width: number;
	readonly x: number;
	readonly y: number;
}

export function paper<M>(h: Html.H<M>, { height, turn, width, x, y }: Sheet) {
	const d = `M${x} ${y}h${width}v${height}h${-width}Z`;
	return h.g
		.attr("transform", `rotate(${turn} ${x + width / 2} ${y + height / 2})`)
		.children(h.path.attrs({ d, opacity: ".35", transform: "translate(2 3)" }), h.path.attrs({ d, fill: "#efe5cb" }));
}
