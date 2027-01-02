import { Schema } from "effect";
import { Cell, isEmpty } from "#ui/sheet/Cell.ts";
import { seen } from "#ui/sheet/seen.ts";

// `at` is the number that the line has in Excel, so lines without anything need no place.
export const Line = Schema.Struct({ at: Schema.Number, cells: Schema.Array(Cell), hidden: Schema.Boolean });
export type Line = typeof Line.Type;

// `unsure` are words with letters that the file writes in a way it never names, so only a person sees whether they are right.
export const Sheet = Schema.Struct({ isText: Schema.Boolean, lines: Schema.Array(Line), name: Schema.String, unsure: Schema.Array(Schema.String) });
export type Sheet = typeof Sheet.Type;

export function lineOf(at: number, cells: readonly (Cell | undefined)[], hidden = false): readonly Line[] {
	const all = Array.from(cells, (cell = "") => (typeof cell === "string" ? seen(cell) : cell));
	const last = all.findLastIndex((cell) => !isEmpty(cell));
	return last === -1 ? [] : [{ at, cells: all.slice(0, last + 1), hidden }];
}
