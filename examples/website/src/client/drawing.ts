import type { Html } from "effect/ui/html";
import { pathsOf } from "#client/pathsOf.ts";
import { type Box, worn } from "#client/worn.ts";
import type { Chalk, Strokes } from "#modules/chalk/shapes.ts";

export const FLIGHT_MS = 900;
export const PIECE_MS = 500;

export interface Timing {
	readonly starts: number;
	readonly writingMs: number;
}

function boxOf(strokes: typeof Strokes.Type): Box {
	const points = strokes.flat();
	const xs = points.map(([x]) => x);
	const ys = points.map(([, y]) => y);
	const [left, top] = [Math.min(...xs) - 8, Math.min(...ys) - 8];
	return { height: Math.max(...ys) + 8 - top, left, top, width: Math.max(...xs) + 8 - left };
}

// A line may go left of or above the place where somebody began.
export function placeOf(strokes: typeof Strokes.Type) {
	const { left, top, width } = boxOf(strokes);
	return { marginLeft: `${left / 10}cqw`, marginTop: `${top / 10}cqw`, width: `${width / 10}cqw` };
}

export function viewBoxOf(strokes: typeof Strokes.Type) {
	const { height, left, top, width } = boxOf(strokes);
	return `${left} ${top} ${width} ${height}`;
}

// A piece that somebody draws right now appears at once along the line. In the replay the pieces of a line wait for each other.
export function drawing<M>(h: Html.H<M>, strokes: typeof Strokes.Type, note: Pick<typeof Chalk.Type, "id" | "rubs">, timing?: Timing) {
	const all = strokes.flat().length;
	let before = 0;
	const lines = pathsOf(strokes).map((d, index) => {
		const { length } = strokes[index] ?? [];
		const waits = timing === undefined ? 0 : timing.starts + (before / all) * timing.writingMs;
		const lasts = timing === undefined ? PIECE_MS : (length / all) * timing.writingMs;
		before += length;
		return h.path
			.key(`${index}`)
			.attrs({ d, pathLength: "1" })
			.style({ "--lasts": `${lasts}ms`, "--starts": `${waits}ms` });
	});
	const { chalk, mask } = worn(h, { ...note, strokes }, boxOf(strokes));
	return h.svg
		.class("strokes")
		.attrs({ "aria-hidden": "true", viewBox: viewBoxOf(strokes) })
		.children(mask, chalk.children(lines));
}
