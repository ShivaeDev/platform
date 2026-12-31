import type { Mark } from "#client/painting/marks.ts";

const ROOM = 100;

// The part of the sheet that has something on it to see, in steps, so that the canvas seldom changes its size.
export function boundsOf(marks: readonly Mark[]) {
	const boxes = marks.filter(({ tool }) => tool !== "wiper" && tool !== "smudge").map(({ box }) => box);
	const left = Math.floor(Math.min(...boxes.map((box) => box.left)) / ROOM) * ROOM;
	const top = Math.floor(Math.min(...boxes.map((box) => box.top)) / ROOM) * ROOM;
	const right = Math.ceil(Math.max(...boxes.map((box) => box.left + box.width)) / ROOM) * ROOM;
	const bottom = Math.ceil(Math.max(...boxes.map((box) => box.top + box.height)) / ROOM) * ROOM;
	return boxes.length === 0 ? { height: 0, left: 0, top: 0, width: 0 } : { height: bottom - top, left, top, width: right - left };
}
