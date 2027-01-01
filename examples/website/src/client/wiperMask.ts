import type { Html } from "effect/ui/html";
import { pathLength } from "#client/pathMath.ts";
import { type Box, placeOnSheet } from "#client/placeOnSheet.ts";
import type { ShownWiperPath } from "#client/wiperPathsByNote.ts";
import type { PublicNote } from "#modules/chalk/shapes.ts";

type Note = Pick<typeof PublicNote.Type, "sheet" | "pieces" | "text" | "x" | "y"> & { readonly id: number | string };

// The wiper paths are black strokes (see note.css), and black hides in a mask. The `#rubbed` filter in index.html blurs them and multiplies their
// opacity by 1.49, so one pass takes 30, 51 or 94 percent of the chalk, as the wiper does with drawn lines in paintMark.ts.
const OPACITY_BY_STRENGTH = { 1: 0.2, 2: 0.342, 3: 0.63 };

function wiperStroke<M>(h: Html.H<M>, { key, points, size, strength }: ShownWiperPath, isNew: boolean) {
	const dotForSinglePoint = points.length === 1 ? "h0.1" : "";
	const dashLongerThanPath = Math.ceil(pathLength(points)) + 1;
	return h.path
		.key(key)
		.class(isNew && "is-new")
		.attrs({
			d: `M${points.map((point) => point.join(" ")).join("L")}${dotForSinglePoint}`,
			"stroke-opacity": `${OPACITY_BY_STRENGTH[strength]}`,
			"stroke-width": `${size}`,
		})
		.style(isNew ? { "--path-length": `${dashLongerThanPath}px` } : {});
}

// Takes the wiped chalk out of a text. Drawn lines are painted on a canvas and wiped there, but a text is an SVG, so a mask hides what lies under the
// wiper paths. A path that was saved after the page was opened draws itself in.
export function wiperMask<M>(
	h: Html.H<M>,
	note: Note,
	{ box, openedAtMs, wiperPaths }: { box: Box; openedAtMs: number; wiperPaths: readonly ShownWiperPath[] },
) {
	const chalkGroup = h.g.key("chalk");
	const chalkRemovingPaths = wiperPaths.filter(({ tool }) => tool === "wiper");
	if (chalkRemovingPaths.length === 0) {
		return { chalk: chalkGroup, mask: null };
	}
	const maskId = `worn-${note.id}`;
	const area = { height: `${box.height}`, width: `${box.width}`, x: `${box.left}`, y: `${box.top}` };
	const { scale, x, y } = placeOnSheet(note);
	const fromSheetToText = `scale(${1 / scale}) translate(${-x} ${-y})`;
	const strokes = chalkRemovingPaths.map((path) => h.lazy(wiperStroke, path, (path.savedAt?.epochMilliseconds ?? 0) > openedAtMs));
	const visibleArea = h.rect.attrs({ ...area, fill: "#fff" });
	const invisibleRectToSizeFilter = h.rect.attrs({ ...area, stroke: "none" });
	return {
		chalk: chalkGroup.attr("mask", `url(#${maskId})`),
		mask: h.mask
			.key("mask")
			.attrs({ id: maskId, maskUnits: "userSpaceOnUse", ...area })
			.children(
				visibleArea,
				h.g
					.class("wiper-paths")
					.attrs({ filter: "url(#rubbed)" })
					.children(invisibleRectToSizeFilter, h.g.attrs({ transform: fromSheetToText }).children(strokes)),
			),
	};
}
