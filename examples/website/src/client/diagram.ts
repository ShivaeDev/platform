import type { Html } from "effect/ui/html";

export function diagram<M>(h: Html.H<M>) {
	const { circle, g, path, rect, svgText } = h;
	const box = { fill: "#26343a", height: "64", rx: "8", width: "156", x: "168" };
	return h.svg
		.class("diagram")
		.attrs({ "aria-label": "One schema gives a form, a table and a live query", role: "img", viewBox: "0 0 340 270" })
		.children(
			path.class("flow").attrs({
				d: "M88 135C130 135 120 48 168 48M88 135H168M88 135C130 135 120 222 168 222",
				fill: "none",
				stroke: "#e6a653",
				"stroke-width": "2",
			}),
			circle.attrs({ cx: "50", cy: "135", fill: "#e6a653", r: "42" }),
			svgText.attrs({ fill: "#22180b", "font-weight": "700", "text-anchor": "middle", x: "50", y: "140" }).children("Schema"),
			g
				.attrs({ fill: "none", stroke: "#8ea5a5", "stroke-width": "2" })
				.children(
					rect.attrs({ ...box, y: "16" }),
					rect.attrs({ height: "24", rx: "4", width: "132", x: "180", y: "42" }),
					rect.attrs({ ...box, y: "103" }),
					path.attrs({ d: "M168 146h156M220 126v41M272 126v41M168 126h156" }),
					rect.attrs({ ...box, y: "190" }),
					path.attrs({ d: "M180 236h20l8-14 12 22 10-16 6 8h76" }),
				),
			g.attrs({ fill: "#c9d3d1" }).children(
				[
					["Form", "34"],
					["Table", "120"],
					["Live query", "209"],
				].map(([name, y]) =>
					svgText
						.key(`${name}`)
						.attrs({ x: "180", y: `${y}` })
						.children(name ?? ""),
				),
			),
		);
}
