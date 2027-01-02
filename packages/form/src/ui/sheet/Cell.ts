import { Schema } from "effect";

// A cell whose file says more than its value: 8005 that stands there as 08005, 0.125 as 12.5%, 5 in dollars, or #N/A, which has no value at all. `wrong`
// says why its text is not what somebody typed, and `shared` that it stands once beside several lines.
export const Marked = Schema.Struct({
	currency: Schema.optionalKey(Schema.String),
	shared: Schema.optionalKey(Schema.Boolean),
	shown: Schema.String,
	value: Schema.NullOr(Schema.Union([Schema.String, Schema.Number])),
	wrong: Schema.optionalKey(Schema.String),
});
export type Marked = typeof Marked.Type;

// A day comes as 2026-12-31, one with a time as 2026-12-31T18:30, since a sheet knows no zone, and a time or a length as 18:30 or 26:30.
export const Cell = Schema.Union([Schema.String, Schema.Number, Schema.Boolean, Marked]);
export type Cell = typeof Cell.Type;

export function isMarked(cell: Cell | undefined): cell is Marked {
	return typeof cell === "object";
}

export function shownIn(cell: Cell | undefined) {
	return isMarked(cell) ? cell.shown : String(cell ?? "").trim();
}

export function valueIn(cell: Cell) {
	return isMarked(cell) ? cell.value : cell;
}

export function isEmpty(cell: Cell | undefined) {
	return shownIn(cell) === "" && !(isMarked(cell) && cell.value === null);
}
