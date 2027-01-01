import { dropMark } from "#client/painting/dropMark.ts";
import type { grain } from "#client/painting/grain.ts";
import type { Mark } from "#client/painting/marks.ts";
import { progress, type Seen } from "#client/painting/seen.ts";
import { smudgeMark } from "#client/painting/smudgeMark.ts";
import { sprayMark } from "#client/painting/sprayMark.ts";
import { starsMark } from "#client/painting/starsMark.ts";
import { tracePath } from "#client/painting/tracePath.ts";
import type { Tool } from "#client/tools/toolbox.ts";

type Brush = CanvasRenderingContext2D;
type Dust = ReturnType<typeof grain>;

// Which part of its way a mark shows right now, and how strongly.
export interface Way {
	readonly alpha: number;
	readonly dust: Dust;
	readonly from: number;
	readonly scale: number;
	readonly to: number;
}

// Three strokes over each other give a rub its soft edge. Together they take 30, 51 or 94 of a hundred parts of the chalk.
const SOFT = [1.2, 0.95, 0.7];
const TAKES = { 1: 0.112, 2: 0.212, 3: 0.61 };

function chalk(on: Brush, { colour, points, width }: Mark, { alpha, dust, from, scale, to }: Way) {
	on.globalAlpha = alpha;
	on.lineWidth = width;
	on.strokeStyle = dust(on, colour, scale, "chalk");
	on.stroke(tracePath(points, from, to));
}

function pencil(on: Brush, { colour, points, width }: Mark, { alpha, dust, from, scale, to }: Way) {
	const path = tracePath(points, from, to);
	on.globalAlpha = alpha;
	on.lineWidth = width;
	on.strokeStyle = dust(on, colour, scale, "pencil");
	on.stroke(path);
	on.translate(width * 0.75, -width * 0.6);
	on.globalAlpha = alpha * 0.45;
	on.lineWidth = width * 0.7;
	on.stroke(path);
}

function side(on: Brush, { colour, points, way, width }: Mark, { alpha, dust, from, scale, to }: Way) {
	const [[x, y] = [0, 0]] = points;
	on.globalAlpha = alpha * 0.74;
	on.lineCap = "butt";
	on.lineWidth = width;
	on.strokeStyle = dust(on, colour, scale, "side");
	on.stroke(
		way < width / 4
			? tracePath(
					[
						[x, y],
						[x + width * 0.4, y],
					],
					0,
					width,
				)
			: tracePath(points, from, to),
	);
}

function wiper(on: Brush, { points, strength, width }: Mark, { from, to }: Way) {
	const path = tracePath(points, from, to);
	on.globalCompositeOperation = "destination-out";
	on.globalAlpha = TAKES[strength];
	for (const wide of SOFT) {
		on.lineWidth = width * wide;
		on.stroke(path);
	}
}

const PAINTS: Record<Tool, (on: Brush, mark: Mark, way: Way) => void> = {
	chalk,
	drop: dropMark,
	pencil,
	side,
	smudge: smudgeMark,
	spray: sprayMark,
	stars: starsMark,
	wiper,
};

export function strokeMark(on: Brush, one: Seen, { dust, now, scale }: { readonly dust: Dust; readonly now: number; readonly scale: number }) {
	const { from, mark } = one;
	const { gone, how, tool, way } = mark;
	const done = progress(one, now);
	if ((done === 1 && (how === "fades" || (how === "goes" && gone >= way))) || (how === "plays" && done === 0)) {
		return;
	}
	const isGrowing = how === "grows" || how === "plays";
	on.save();
	on.lineCap = "round";
	on.lineJoin = "round";
	PAINTS[tool](on, mark, {
		alpha: how === "fades" ? 1 - done : 1,
		dust,
		from: how === "goes" ? from + (gone - from) * done : 0,
		scale,
		to: isGrowing ? from + (way - from) * done : way,
	});
	on.restore();
}
