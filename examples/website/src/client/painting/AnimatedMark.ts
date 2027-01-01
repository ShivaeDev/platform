import { CREATURE_FLIGHT_MS, lineWritingMs, PIECE_DURATION_MS, SWEEP_ANIMATION_MS } from "#client/lineAnimation.ts";
import type { Mark } from "#client/painting/marks.ts";

// A mark is one chalk line, or one path of a wiper, as the canvas paints it. This is a mark with the state of its animation. A line that somebody
// draws arrives in pieces of half a second, and each makes it grow for as long. 15 minutes later the janitor, a background job, sweeps it away piece
// by piece. Each of these animations goes on from `lengthAtStart`, the length that was already drawn or swept. A line that is written waits until the
// visitor's creature, a little flying avatar, has arrived.
export interface AnimatedMark {
	readonly hasChanged: boolean;
	readonly lengthAtStart: number;
	readonly mark: Mark;
	readonly startedAtMs: number;
}

const FADE_MS = 400;

export function resumeLength({ animation, sweptLength }: Mark, previous: Mark | undefined) {
	if (animation === "sweep") {
		return previous?.sweptLength ?? sweptLength;
	}
	return previous?.animation === animation ? previous.totalLength : 0;
}

function animationDurationMs({ animation, points }: Mark) {
	return { fade: FADE_MS, grow: PIECE_DURATION_MS, none: 0, sweep: SWEEP_ANIMATION_MS, write: lineWritingMs(points.length) }[animation];
}

export function animationProgress({ mark, startedAtMs }: AnimatedMark, timeMs: number) {
	const durationMs = animationDurationMs(mark);
	if (durationMs === 0) {
		return 1;
	}
	const delayMs = mark.animation === "write" ? CREATURE_FLIGHT_MS : 0;
	return Math.min(1, Math.max(0, (timeMs - startedAtMs - delayMs) / durationMs));
}

export function isSameMark({ animation, key, sweptLength, totalLength }: Mark, other: Mark | undefined) {
	return animation === other?.animation && key === other.key && totalLength === other.totalLength && sweptLength === other.sweptLength;
}

const WAIT_FOR_MORE_POINTS_MS = 700;

// Whether the mark will probably stay as it is. One that has just changed is likely still being drawn and about to change again.
export function isSettled(animatedMark: AnimatedMark, timeMs: number) {
	const mayStillGrow = animatedMark.hasChanged && timeMs - animatedMark.startedAtMs < WAIT_FOR_MORE_POINTS_MS;
	return animationProgress(animatedMark, timeMs) === 1 && !mayStillGrow;
}
