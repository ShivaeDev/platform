import type { Html } from "effect/ui/html";
import type { Chalk } from "#modules/chalk/shapes.ts";

export interface Box {
	readonly height: number;
	readonly left: number;
	readonly top: number;
	readonly width: number;
}

// The wiper is a line in the negative: each rub takes a fifth of the chalk, and the filter in index.html softens it.
export function worn<M>(h: Html.H<M>, { id, rubs, strokes }: Pick<typeof Chalk.Type, "id" | "rubs" | "strokes">, { height, left, top, width }: Box) {
	const chalk = h.g.key("chalk");
	if (rubs.length === 0) {
		return { chalk, mask: null };
	}
	const mask = `worn-${id}`;
	const area = { height: `${height}`, width: `${width}`, x: `${left}`, y: `${top}` };
	const lines = rubs.map(({ key, points, size }) =>
		h.path
			.key(key)
			.attrs({ d: `M${points.map((point) => point.join(" ")).join("L")}${points.length === 1 ? "h0.1" : ""}`, "stroke-width": `${size}` }),
	);
	return {
		chalk: chalk.attr("mask", `url(#${mask})`),
		mask: h.mask
			.key("mask")
			.attrs({ id: mask, maskUnits: "userSpaceOnUse", ...area })
			.children(
				h.rect.attrs({ ...area, fill: "#fff" }),
				h.g
					.class("rubs")
					.attrs({ filter: `url(#${strokes === null ? "rubbed-text" : "rubbed-line"})` })
					.children(h.rect.attrs({ ...area, stroke: "none" }), lines),
			),
	};
}
