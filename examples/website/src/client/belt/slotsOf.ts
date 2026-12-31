// Every number of rows divides it, so a note keeps its row when a gap of whole spans closes.
export const SPAN = 24;

interface Item {
	readonly id: number;
}

// Which place each note has on the shelf. A new note takes the next one and nobody else moves. Where many were wiped, the older ones close up.
export function slotsOf(notes: readonly Item[]): ReadonlyMap<number, number> {
	const slots = new Map<number, number>();
	let before: number | undefined;
	let closed = 0;
	for (const { id } of notes.toSorted((one, other) => other.id - one.id)) {
		closed += before === undefined ? 0 : Math.floor((before - id - 1) / SPAN) * SPAN;
		slots.set(id, id + closed);
		before = id;
	}
	return slots;
}
