export const NARROWEST = 18;
const LETTER = 0.42;
const LONGEST = 0.3;

// In rem. The names stand on a server too, where nothing can be measured, so every letter counts the same.
export function widthOf(name: string, room: number) {
	return Math.min(name.length * LETTER, room * LONGEST);
}

// Only the first and the last name may leave the middle of their row, or one would stand under another row.
export function edgeOf(names: readonly string[], stops: readonly number[], row: number) {
	const at = stops[row] ?? 0;
	const half = widthOf(names[row] ?? "", NARROWEST) / 2 / (NARROWEST * 0.8);
	if (row === 0 && at < Math.min(half, 0.5)) {
		return "start";
	}
	return row === stops.length - 1 && at > Math.max(1 - half, 0.5) ? "end" : "middle";
}
