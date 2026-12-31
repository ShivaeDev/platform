import { edgeOf, widthOf } from "#nameRoom.ts";

const BETWEEN = 0.6;
const FEW = 12;
const MOST = 8;

interface Named {
	// Which end keeps its name when not both can: the newest of the rows, the zero of the numbers.
	readonly end: "first" | "last";
	readonly names: readonly string[];
	readonly plot: number;
	readonly room: number;
	readonly stops: readonly number[];
}
type Apart = (one: number, other: number) => boolean;

function apartIn({ names, plot, room, stops }: Named): Apart {
	function reach(row: number) {
		const wide = widthOf(names[row] ?? "", room);
		const middle = (stops[row] ?? 0) * plot;
		const left = { end: plot - wide, middle: middle - wide / 2, start: 0 }[edgeOf(names, stops, row)];
		return { left, right: left + wide };
	}
	return (one, other) => reach(one).right + BETWEEN <= reach(other).left;
}

function isEven(stops: readonly number[]) {
	const step = ((stops.at(-1) ?? 0) - (stops[0] ?? 0)) / Math.max(1, stops.length - 1);
	return stops.every((stop, row) => row === 0 || Math.abs(stop - (stops[row - 1] ?? 0) - step) < 1e-6);
}

function everyFew({ end, stops: { length } }: Named, apart: Apart) {
	const last = length - 1;
	function every(step: number) {
		const rows = Array.from({ length: Math.floor(last / step) + 1 }, (_, index) => index * step);
		return end === "first" ? rows : rows.map((row) => last - row).toReversed();
	}
	const least = length <= FEW ? 1 : Math.ceil(last / (MOST - 1));
	const steps = Array.from({ length: Math.max(1, last) }, (_, index) => index + 1);
	const fitting = steps.filter((step) => step >= least && every(step).every((row, index, rows) => index === 0 || apart(rows[index - 1] ?? 0, row)));
	const first = fitting[0] ?? length;
	return every(fitting.find((step) => last % step === 0 && step < first * 2) ?? first);
}

function asManyAsFit({ stops }: Named, apart: Apart) {
	const last = stops.length - 1;
	const kept = [0];
	for (let row = 1; row < last; row += 1) {
		if (apart(kept.at(-1) ?? 0, row) && apart(row, last)) {
			kept.push(row);
		}
	}
	return apart(0, last) ? [...kept, last] : [last];
}

// The rows that get a name where there is this much room, as evenly as the rows themselves stand.
export function namedRows(named: Named) {
	if (named.stops.length === 0) {
		return [];
	}
	return (isEven(named.stops) ? everyFew : asManyAsFit)(named, apartIn(named));
}
