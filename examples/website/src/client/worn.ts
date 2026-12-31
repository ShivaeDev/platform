import type { Html } from "effect/ui/html";
import { wayOf } from "#client/distance.ts";
import { type Box, placeOnSheet } from "#client/placeOnSheet.ts";
import type { Rub } from "#client/rubsOn.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = Pick<typeof Chalk.Type, "part" | "strokes" | "text" | "x" | "y"> & { readonly id: number | string };

// The filter stretches these to the shares that `strokeMark` takes.
const TAKES = { 1: 0.2, 2: 0.342, 3: 0.63 };

function line<M>(h: Html.H<M>, { key, points, size, strength }: Rub, isNew: boolean) {
	return h.path
		.key(key)
		.class(isNew && "new")
		.attrs({
			d: `M${points.map((point) => point.join(" ")).join("L")}${points.length === 1 ? "h0.1" : ""}`,
			"stroke-opacity": `${TAKES[strength]}`,
			"stroke-width": `${size}`,
		})
		.style(isNew ? { "--way": `${Math.ceil(wayOf(points)) + 1}px` } : {});
}

// What `strokeMark` does for lines, for words: a mask takes the same share of them, and the filter in index.html softens it.
export function worn<M>(h: Html.H<M>, note: Note, { box, openedAt, rubs }: { box: Box; openedAt: number; rubs: readonly Rub[] }) {
	const chalk = h.g.key("chalk");
	const wipers = rubs.filter(({ tool }) => tool === "wiper");
	if (wipers.length === 0) {
		return { chalk, mask: null };
	}
	const { height, left, top, width } = box;
	const mask = `worn-${note.id}`;
	const area = { height: `${height}`, width: `${width}`, x: `${left}`, y: `${top}` };
	const { scale, x, y } = placeOnSheet(note);
	const lines = wipers.map((rub) => h.lazy(line, rub, (rub.rubbedAt?.epochMilliseconds ?? 0) > openedAt));
	return {
		chalk: chalk.attr("mask", `url(#${mask})`),
		mask: h.mask
			.key("mask")
			.attrs({ id: mask, maskUnits: "userSpaceOnUse", ...area })
			.children(
				h.rect.attrs({ ...area, fill: "#fff" }),
				h.g
					.class("rubs")
					.attrs({ filter: "url(#rubbed)" })
					.children(
						h.rect.attrs({ ...area, stroke: "none" }),
						h.g.attrs({ transform: `scale(${1 / scale}) translate(${-x} ${-y})` }).children(lines),
					),
			),
	};
}
