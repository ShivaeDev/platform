import { Equal } from "effect";
import { type MarkedRow, markedAt } from "#rowIdentity.ts";

type Marked = typeof MarkedRow.Type | null;
interface Rows {
	readonly rows: Parameters<typeof markedAt>[0];
	readonly sideways: boolean;
	readonly stops: readonly number[];
}
interface Spot {
	readonly across: number;
	readonly down: number;
}

// Of two rows in one place the later is found, because it is the one that is seen.
function nearest({ sideways, stops }: Rows, { across, down }: Spot) {
	const at = sideways ? down : across;
	let found = 0;
	for (const [index, stop] of stops.entries()) {
		if (Math.abs(stop - at) <= Math.abs((stops[found] ?? 0) - at)) {
			found = index;
		}
	}
	return found;
}

// A pointer that stays on its row changes nothing, and then nothing is drawn.
export function pointedRow(given: Rows, marked: Marked, spot: Spot) {
	const index = nearest(given, spot);
	const next = markedAt(given.rows, index, given.stops[index] ?? null);
	return Equal.equals(marked, next) ? marked : next;
}
