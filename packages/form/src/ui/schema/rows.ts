import { Predicate } from "effect";
import { moved } from "@shivaedev/kit/sorting/moved.ts";
import type { Values } from "#ui/schema/Plan.ts";

export const KEY = "~row";

// A row of a list while somebody edits it. Its key stays when the rows above it go, `from` is what it held before, and `start` what a new one
// begins with. One that somebody removed stays in its place as `gone` until the save, so that it can be put back with all that was typed into it.
// `back` is one that was put back, which outlives a save that took it out of the record, `filled` came from a button with the whole list, and
// `hidden` is under a key that the page does not name.
export interface RowDraft {
	readonly back?: boolean;
	readonly filled?: boolean;
	readonly from?: unknown;
	readonly gone?: number;
	readonly hidden?: boolean;
	readonly start?: Values | undefined;
	readonly [KEY]: string;
}

function isRow(value: unknown): value is RowDraft {
	return Predicate.hasProperty(value, KEY);
}

export function isRows(draft: unknown): draft is readonly RowDraft[] {
	return Array.isArray(draft) && draft.every(isRow);
}

export function withGone(draft: unknown): readonly RowDraft[] {
	return isRows(draft) ? draft : [];
}

export function rowsIn(draft: unknown): readonly RowDraft[] {
	return withGone(draft).filter(({ gone }) => gone === undefined);
}

export function withHeld(rows: readonly RowDraft[], held: readonly unknown[]): readonly RowDraft[] {
	return rows.map((row, at) => ({ from: held[at], ...(row.gone !== undefined && { gone: row.gone }), [KEY]: keyOf(row) }));
}

export function withMoved(draft: unknown, from: number, to: number): readonly RowDraft[] {
	return [...moved(rowsIn(draft), from, to), ...withGone(draft).filter(({ gone }) => gone !== undefined)];
}

export function keyOf({ [KEY]: key }: RowDraft): string {
	return key;
}

export function newRow(at: number, start?: Values): RowDraft {
	return { start, [KEY]: `+${at}` };
}

export function isNew(row: RowDraft): boolean {
	return row.from === undefined;
}

export function withNewRow(rows: readonly RowDraft[], start: Values): readonly RowDraft[] {
	const taken = new Set(rows.map(keyOf));
	const free = rows.findIndex((_, at) => !taken.has(`+${at + 1}`));
	return [...rows, newRow(free === -1 ? rows.length + 1 : free + 1, start)];
}
