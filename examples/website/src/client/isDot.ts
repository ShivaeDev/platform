import { boxOf } from "#client/placeOnSheet.ts";

interface Line {
	readonly points: readonly (readonly [number, number])[];
	readonly top: number;
	readonly x: number;
}

const CLOSE = 90;

export function isDot({ top, x }: Line, last: Line | undefined) {
	if (last === undefined) {
		return false;
	}
	const box = boxOf(last.points);
	const [toX, toY] = [x - last.x - box.left, top - last.top - box.top];
	return toX > -CLOSE && toX < box.width + CLOSE && toY > -CLOSE && toY < box.height + CLOSE;
}
