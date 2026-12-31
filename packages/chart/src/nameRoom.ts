export const NARROWEST = 15;
const LETTER = 0.42;
const LONGEST = 0.3;

// In rem. The names stand on a server too, where nothing can be measured, so every letter counts the same.
export function widthOf(name: string, room: number) {
	return Math.min(name.length * LETTER, room * LONGEST);
}

// Under its row, but never over the end of the chart, where a name moves in as far as it is wide.
export function leftOf(name: string, at: string) {
	const half = `min(${widthOf(name, Number.POSITIVE_INFINITY) / 2}rem, ${LONGEST * 50}cqi)`;
	return `clamp(${half}, ${at}, 100% - ${half})`;
}
