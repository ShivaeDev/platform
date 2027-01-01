import { type AnimatedMark, animationProgress } from "#client/painting/AnimatedMark.ts";
import type { createGrain } from "#client/painting/createGrain.ts";
import type { Mark } from "#client/painting/marks.ts";
import { paintDrops } from "#client/painting/paintDrops.ts";
import { paintSmudge } from "#client/painting/paintSmudge.ts";
import { paintSpray } from "#client/painting/paintSpray.ts";
import { paintStars } from "#client/painting/paintStars.ts";
import { tracePath } from "#client/painting/tracePath.ts";
import type { Tool } from "#client/tools/toolbox.ts";

type Context = CanvasRenderingContext2D;

interface PaintOptions {
	readonly grain: ReturnType<typeof createGrain>;
	readonly scale: number;
}

// The part of a mark that is visible at this moment of its animation: `from` and `to` are lengths along its path, in thousandths of the
// sheet's width like everything in a mark, and `scale` is the number of canvas pixels in one of them.
export interface VisibleRange extends PaintOptions {
	readonly alpha: number;
	readonly from: number;
	readonly to: number;
}

const PENCIL_SECOND_STROKE = { alpha: 0.45, right: 0.75, up: 0.6, width: 0.7 };
const CHALK_SIDE_ALPHA = 0.74;

// The wiper goes over its path three times, each time narrower, for a soft edge. Together they remove 30, 51 or 94 percent of the chalk.
const WIPER_STROKE_WIDTHS = [1.2, 0.95, 0.7];
const WIPER_ALPHA_BY_STRENGTH = { 1: 0.112, 2: 0.212, 3: 0.61 };

function strokeChalk(context: Context, { colour, points, width }: Mark, { alpha, from, grain, scale, to }: VisibleRange) {
	context.globalAlpha = alpha;
	context.lineWidth = width;
	context.strokeStyle = grain(context, colour, scale, "chalk");
	context.stroke(tracePath(points, { from, to }));
}

function strokePencil(context: Context, { colour, points, width }: Mark, { alpha, from, grain, scale, to }: VisibleRange) {
	const path = tracePath(points, { from, to });
	context.globalAlpha = alpha;
	context.lineWidth = width;
	context.strokeStyle = grain(context, colour, scale, "pencil");
	context.stroke(path);
	context.translate(width * PENCIL_SECOND_STROKE.right, -width * PENCIL_SECOND_STROKE.up);
	context.globalAlpha = alpha * PENCIL_SECOND_STROKE.alpha;
	context.lineWidth = width * PENCIL_SECOND_STROKE.width;
	context.stroke(path);
}

function shortDab([x, y]: Mark["points"][number], width: number) {
	const end = [x + width * 0.4, y] as const;
	return tracePath([[x, y], end], { from: 0, to: width });
}

function strokeChalkSide(context: Context, { colour, points, totalLength, width }: Mark, { alpha, from, grain, scale, to }: VisibleRange) {
	const [start = [0, 0]] = points;
	const isTap = totalLength < width / 4;
	context.globalAlpha = alpha * CHALK_SIDE_ALPHA;
	context.lineCap = "butt";
	context.lineWidth = width;
	context.strokeStyle = grain(context, colour, scale, "side");
	context.stroke(isTap ? shortDab(start, width) : tracePath(points, { from, to }));
}

function wipeChalk(context: Context, { points, strength, width }: Mark, { from, to }: VisibleRange) {
	const path = tracePath(points, { from, to });
	context.globalCompositeOperation = "destination-out";
	context.globalAlpha = WIPER_ALPHA_BY_STRENGTH[strength];
	for (const strokeWidth of WIPER_STROKE_WIDTHS) {
		context.lineWidth = width * strokeWidth;
		context.stroke(path);
	}
}

const PAINTERS_BY_TOOL: Record<Tool, (context: Context, mark: Mark, range: VisibleRange) => void> = {
	chalk: strokeChalk,
	drop: paintDrops,
	pencil: strokePencil,
	side: strokeChalkSide,
	smudge: paintSmudge,
	spray: paintSpray,
	stars: paintStars,
	wiper: wipeChalk,
};

function isInvisible({ animation, sweptLength, totalLength }: Mark, progress: number) {
	const isFadedOut = animation === "fade" && progress === 1;
	const isSweptAway = animation === "sweep" && progress === 1 && sweptLength >= totalLength;
	const isNotYetWritten = animation === "write" && progress === 0;
	return isFadedOut || isSweptAway || isNotYetWritten;
}

function visibleLengths({ lengthAtStart, mark }: AnimatedMark, progress: number) {
	const { animation, sweptLength, totalLength } = mark;
	if (animation === "sweep") {
		return { from: lengthAtStart + (sweptLength - lengthAtStart) * progress, to: totalLength };
	}
	if (animation === "grow" || animation === "write") {
		return { from: 0, to: lengthAtStart + (totalLength - lengthAtStart) * progress };
	}
	return { from: 0, to: totalLength };
}

export function paintMark(context: Context, animatedMark: AnimatedMark, { grain, scale, timeMs }: PaintOptions & { readonly timeMs: number }) {
	const { mark } = animatedMark;
	const progress = animationProgress(animatedMark, timeMs);
	if (isInvisible(mark, progress)) {
		return;
	}
	const alpha = mark.animation === "fade" ? 1 - progress : 1;
	context.save();
	context.lineCap = "round";
	context.lineJoin = "round";
	PAINTERS_BY_TOOL[mark.tool](context, mark, { ...visibleLengths(animatedMark, progress), alpha, grain, scale });
	context.restore();
}
