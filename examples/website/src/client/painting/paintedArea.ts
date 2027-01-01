import type { Mark } from "#client/painting/marks.ts";

const AREA_STEP = 100;

function roundDownToStep(position: number) {
	return Math.floor(position / AREA_STEP) * AREA_STEP;
}

function roundUpToStep(position: number) {
	return Math.ceil(position / AREA_STEP) * AREA_STEP;
}

// The part of the sheet that the canvas has to cover, in thousandths of the sheet's width. It is rounded to large steps, so that the canvas
// seldom changes its size while a line grows. The wiper and the wet finger only change chalk that is already there, so they add nothing.
export function paintedArea(marks: readonly Mark[]) {
	const boxes = marks.filter(({ tool }) => tool !== "wiper" && tool !== "smudge").map(({ box }) => box);
	if (boxes.length === 0) {
		return { height: 0, left: 0, top: 0, width: 0 };
	}
	const left = roundDownToStep(Math.min(...boxes.map((box) => box.left)));
	const top = roundDownToStep(Math.min(...boxes.map((box) => box.top)));
	const right = roundUpToStep(Math.max(...boxes.map((box) => box.left + box.width)));
	const bottom = roundUpToStep(Math.max(...boxes.map((box) => box.top + box.height)));
	return { height: bottom - top, left, top, width: right - left };
}
