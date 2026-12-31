import type { grain } from "#client/grain.ts";
import { progress, type Seen } from "#client/seen.ts";
import { tracePath } from "#client/tracePath.ts";

// Three strokes over each other give a rub its soft edge. Together they take three tenths of the chalk, and more only at a second pass.
const SOFT = [1.2, 0.95, 0.7];
const TAKES = 0.112;

type Dust = ReturnType<typeof grain>;

export function strokeMark(
	on: CanvasRenderingContext2D,
	one: Seen,
	{ dust, now, scale }: { readonly dust: Dust; readonly now: number; readonly scale: number },
) {
	const { from, mark } = one;
	const { colour, how, points, way, width } = mark;
	const done = progress(one, now);
	if ((how === "goes" && done === 1) || (how === "plays" && done === 0)) {
		return;
	}
	const isGrowing = how === "grows" || how === "plays";
	const path = tracePath(points, how === "goes" ? way * done : 0, isGrowing ? from + (way - from) * done : way);
	on.lineCap = "round";
	on.lineJoin = "round";
	if (colour === null) {
		on.globalCompositeOperation = "destination-out";
		on.globalAlpha = TAKES;
		on.strokeStyle = "#000";
	} else {
		on.globalCompositeOperation = "source-over";
		on.globalAlpha = how === "fades" ? 1 - done : 1;
		on.strokeStyle = dust(on, colour, scale);
	}
	for (const wide of colour === null ? SOFT : [1]) {
		on.lineWidth = width * wide;
		on.stroke(path);
	}
}
