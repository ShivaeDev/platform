import type { Mark } from "#client/painting/marks.ts";

const AREA_STEP = 100;

// The part of the sheet that the canvas has to cover, in thousandths of the sheet's width. It is rounded to large steps, so that the canvas
// seldom changes its size while a line grows. The wiper and the wet finger only change chalk that is already there, so they add nothing.
export function paintedArea(marks: readonly Mark[]) {
	const boxes = marks.filter(({ tool }) => tool !== "wiper" && tool !== "smudge").map(({ box }) => box);
	if (boxes.length === 0) {
		return { height: 0, left: 0, top: 0, width: 0 };
	}
	const left = AREA_STEP * Math.floor(Math.min(...boxes.map((box) => box.left)) / AREA_STEP);
	const top = AREA_STEP * Math.floor(Math.min(...boxes.map((box) => box.top)) / AREA_STEP);
	const right = AREA_STEP * Math.ceil(Math.max(...boxes.map((box) => box.left + box.width)) / AREA_STEP);
	const bottom = AREA_STEP * Math.ceil(Math.max(...boxes.map((box) => box.top + box.height)) / AREA_STEP);
	return { height: bottom - top, left, top, width: right - left };
}
