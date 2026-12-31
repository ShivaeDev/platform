import type { Mark } from "#client/marks.ts";

const ROOM = 100;
// The part of the sheet that has lines on it, in steps, so that the canvas seldom changes its size.
export function boundsOf(marks: readonly Mark[]) {
	const lines = marks.filter(({ colour }) => colour !== null).map(({ box }) => box);
	const left = Math.floor((Math.min(...lines.map((box) => box.left)) - 8) / ROOM) * ROOM;
	const top = Math.floor((Math.min(...lines.map((box) => box.top)) - 8) / ROOM) * ROOM;
	const right = Math.ceil((Math.max(...lines.map((box) => box.left + box.width)) + 8) / ROOM) * ROOM;
	const bottom = Math.ceil((Math.max(...lines.map((box) => box.top + box.height)) + 8) / ROOM) * ROOM;
	return lines.length === 0 ? { height: 0, left: 0, top: 0, width: 0 } : { height: bottom - top, left, top, width: right - left };
}
