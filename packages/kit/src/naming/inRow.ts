import { ambient } from "#adapters/ambient.ts";

const row = ambient("");

export const rowNow = row.now;

// What stands in a row whose id is known belongs to that row, so it goes where the row goes and needs no id of its own.
export function inRow<C>(id: string, draw: () => C): C {
	return row.within(`${row.now()} ${id}`, draw);
}
