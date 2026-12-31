import { SPAN } from "#client/belt/slotsOf.ts";

const ROWS = [8, 6, 4, 3, 2].map((share) => SPAN / share);

// How many rows a shelf needs that is so many times as wide as high, for square places.
export function rowsFor(slots: readonly number[], shape: number) {
	const [first, last] = [Math.min(...slots), Math.max(...slots)];
	return ROWS.find((rows) => Math.floor(last / rows) - Math.floor(first / rows) < rows * shape) ?? SPAN / 2;
}
