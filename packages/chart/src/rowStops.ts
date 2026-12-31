import { type Place, placeOf } from "#amount.ts";

export function evenStops(count: number) {
	return Array.from({ length: count }, (_, index) => (count === 1 ? 0.5 : index / (count - 1)));
}

// Every row in the middle of a share of its own.
export function shareStops(count: number) {
	return Array.from({ length: count }, (_, index) => (index + 0.5) / count);
}

// Rows in the order of their places and as far apart. One without a place cannot stand anywhere.
export function placeRows<Row>(rows: readonly Row[], at: (row: Row) => Place) {
	const placed = rows
		.map((row) => ({ place: placeOf(at(row)), row }))
		.filter(({ place }) => Number.isFinite(place))
		.toSorted((one, other) => one.place - other.place);
	const first = placed[0]?.place ?? 0;
	const length = (placed.at(-1)?.place ?? 0) - first;
	return { rows: placed.map(({ row }) => row), stops: placed.map(({ place }) => (length === 0 ? 0.5 : (place - first) / length)) };
}
