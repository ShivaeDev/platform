import type { Html } from "effect/ui/html";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

const MOST_POINTS = 24;
const SIDE = 20;

// The line itself, in few points and as big as its place.
export function outline(strokes: NonNullable<Note["strokes"]>) {
	const all = strokes.flat();
	const step = Math.max(1, Math.ceil(all.length / MOST_POINTS));
	const points = all.filter((_, index) => index % step === 0 || index === all.length - 1);
	const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
	const [left, top] = [Math.min(...xs), Math.min(...ys)];
	const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
	const scale = SIDE / Math.max(width, height, 1);
	const placed = points.map((point) =>
		[point[0] - left - width / 2, point[1] - top - height / 2].map((value) => (value * scale).toFixed(1)).join(" "),
	);
	return `M${placed.join("L")}${points.length === 1 ? "h0.1" : ""}`;
}

// A tiny copy of what somebody made, so that they know it again. Of words it is the first letter.
export function glyph<M>(h: Html.H<M>, { strokes, text }: Pick<Note, "strokes" | "text">) {
	return h.svg
		.attrs({ "aria-hidden": "true", viewBox: "-12 -12 24 24" })
		.children(
			strokes === null || strokes.flat().length === 0
				? h.svgText.attrs({ x: "0", y: "8" }).children((text ?? "").slice(0, 1))
				: h.path.attr("d", outline(strokes)),
		);
}
