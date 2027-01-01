import type { Html } from "effect/ui/html";
import { holds, type Span } from "#calendar/span.ts";

// What a screen reader says of a day after its date. The focus is on the button, and not every reader says what its cell says of itself.
const NOTES = { first: "First day", last: "Last day", picked: "Picked", taken: "Taken" };
type Note = keyof typeof NOTES;

function placeIn({ from, to }: Span, day: string): Note {
	if (from === to) {
		return "picked";
	}
	if (day === from) {
		return "first";
	}
	return day === to ? "last" : "picked";
}

export function notesOn(day: string, { taken, value }: { readonly taken: readonly Span[]; readonly value: Span | null }): readonly Note[] {
	const notes: readonly (Note | false)[] = [
		value !== null && holds(value, day) && placeIn(value, day),
		taken.some((each) => holds(each, day)) && "taken",
	];
	return notes.filter((note) => note !== false);
}

// The texts that the days point to with `aria-describedby`.
export function dayNotes<M>(h: Html.H<M>, id: string) {
	return Object.entries(NOTES).map(([note, said]) => h.span.attrs({ hidden: "", id: `${id}-${note}` }).children(said));
}
