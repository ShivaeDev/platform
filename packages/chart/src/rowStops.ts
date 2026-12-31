export function evenStops(count: number) {
	return Array.from({ length: count }, (_, index) => (count === 1 ? 0.5 : index / (count - 1)));
}

// Every row in the middle of a share of its own.
export function bandStops(count: number) {
	return Array.from({ length: count }, (_, index) => (index + 0.5) / count);
}

// Rows as far apart as their numbers, such as the moments they were measured at.
export function placedStops(places: readonly number[]) {
	const [first, last] = [Math.min(...places), Math.max(...places)];
	return first === last ? evenStops(places.length) : places.map((place) => (place - first) / (last - first));
}
