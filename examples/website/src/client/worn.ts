import type { Html } from "effect/ui/html";
import { wayOf } from "#client/distance.ts";
import { type Box, placeOnSheet } from "#client/placeOnSheet.ts";
import type { Rub } from "#client/rubsOn.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = Pick<typeof Chalk.Type, "part" | "strokes" | "text" | "x" | "y"> & { readonly id: number | string };

function line<M>(h: Html.H<M>, { key, points, size }: Rub, isNew: boolean) {
	return h.path
		.key(key)
		.class(isNew && "new")
		.attrs({ d: `M${points.map((point) => point.join(" ")).join("L")}${points.length === 1 ? "h0.1" : ""}`, "stroke-width": `${size}` })
		.style(isNew ? { "--way": `${Math.ceil(wayOf(points)) + 1}px` } : {});
}

// The wiper is a line in the negative: each rub takes a fifth of the chalk, and the filter in index.html softens it.
export function worn<M>(h: Html.H<M>, note: Note, { box, openedAt, rubs }: { box: Box; openedAt: number; rubs: readonly Rub[] }) {
	const chalk = h.g.key("chalk");
	if (rubs.length === 0) {
		return { chalk, mask: null };
	}
	const { height, left, top, width } = box;
	const mask = `worn-${note.id}`;
	const area = { height: `${height}`, width: `${width}`, x: `${left}`, y: `${top}` };
	const { scale, x, y } = placeOnSheet(note);
	const lines = rubs.map((rub) => h.lazy(line, rub, (rub.rubbedAt?.epochMilliseconds ?? 0) > openedAt));
	return {
		chalk: chalk.attr("mask", `url(#${mask})`),
		mask: h.mask
			.key("mask")
			.attrs({ id: mask, maskUnits: "userSpaceOnUse", ...area })
			.children(
				h.rect.attrs({ ...area, fill: "#fff" }),
				h.g
					.class("rubs")
					.attrs({ filter: `url(#${note.strokes === null ? "rubbed-text" : "rubbed-line"})` })
					.children(
						h.rect.attrs({ ...area, stroke: "none" }),
						h.g.attrs({ transform: `scale(${1 / scale}) translate(${-x} ${-y})` }).children(lines),
					),
			),
	};
}
