import { placeOnSheet } from "#client/placeOnSheet.ts";
import type { Swipe } from "#client/wiperPointer.ts";
import type { Pass } from "#client/wiping.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

// The points of all chalk that the wiper could touch on its sheet: those of the lines, and the letters that it is over.
export function marksOn(swipe: Swipe | undefined, notes: readonly (typeof Chalk.Type)[]): Pass["over"] {
	if (swipe === undefined) {
		return new Map();
	}
	const live = notes.filter(({ part, stage }) => stage === "live" && part === swipe.part);
	return new Map(
		live.flatMap((note): [number, readonly (readonly [number, number])[]][] => {
			const { x, y } = placeOnSheet(note);
			const marks = note.strokes?.flat().map(([toX, toY]) => [x + toX, y + toY] as const) ?? swipe.letters.get(note.id);
			return marks === undefined ? [] : [[note.id, marks]];
		}),
	);
}
