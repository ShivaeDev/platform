import type { Html } from "effect/ui/html";
import type { Strokes } from "#modules/chalk/shapes.ts";

export const FLIGHT_MS = 900;

function boxOf(strokes: typeof Strokes.Type) {
	const xs = strokes.flatMap((stroke) => stroke.map(([x]) => x));
	const ys = strokes.flatMap((stroke) => stroke.map(([, y]) => y));
	const [left, top] = [Math.min(...xs) - 8, Math.min(...ys) - 8];
	return { height: Math.max(...ys) + 8 - top, left, top, width: Math.max(...xs) + 8 - left };
}

function lineOf(stroke: (typeof Strokes.Type)[number]) {
	return `M${stroke.map(([x, y]) => `${x} ${y}`).join("L")}`;
}

// A stroke may go left of or above the place where somebody began.
export function placeOf(strokes: typeof Strokes.Type) {
	const { left, top, width } = boxOf(strokes);
	return { marginLeft: `${left / 10}cqw`, marginTop: `${top / 10}cqw`, width: `${width / 10}cqw` };
}

export function drawing<M>(h: Html.H<M>, strokes: typeof Strokes.Type, writingMs = 0) {
	const { height, left, top, width } = boxOf(strokes);
	const all = strokes.reduce((sum, { length }) => sum + length, 0);
	let before = 0;
	const lines = strokes.map((stroke, index) => {
		const starts = (before / all) * writingMs;
		before += stroke.length;
		return h.path
			.key(`${index}`)
			.attrs({ d: lineOf(stroke), pathLength: "1" })
			.style({ "--lasts": `${(stroke.length / all) * writingMs}ms`, "--starts": `${FLIGHT_MS + starts}ms` });
	});
	return h.svg
		.class("strokes")
		.attrs({ "aria-hidden": "true", viewBox: `${left} ${top} ${width} ${height}` })
		.children(lines);
}
