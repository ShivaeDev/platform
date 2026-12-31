import { boxOf, placeOnSheet } from "#client/placeOnSheet.ts";
import type { Chalk, Rubbed } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;
export type Rub = typeof Rubbed.Type;

// Which rubs lie over which note: those of its sheet that cross it and began when it was there already.
export function rubsOn(notes: readonly Note[], rubs: readonly Rub[]): ReadonlyMap<number, readonly Rub[]> {
	const placed = rubs.map((rub) => ({ box: boxOf(rub.points), rub })).toReversed();
	return new Map(
		notes.flatMap((note): [number, readonly Rub[]][] => {
			const { liveAt, strokes, text } = note;
			if (liveAt === null || (strokes === null && text === null)) {
				return [];
			}
			const { box } = placeOnSheet(note);
			const over = placed.filter(
				({ box: { height, left, top, width }, rub }) =>
					rub.part === note.part
					&& rub.beganAt.epochMilliseconds >= liveAt.epochMilliseconds
					&& left - rub.size / 2 <= box.left + box.width
					&& left + width + rub.size / 2 >= box.left
					&& top - rub.size / 2 <= box.top + box.height
					&& top + height + rub.size / 2 >= box.top,
			);
			return over.length === 0 ? [] : [[note.id, over.map(({ rub }) => rub)]];
		}),
	);
}
