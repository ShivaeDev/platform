import { boxOf, placeOnSheet } from "#client/placeOnSheet.ts";
import type { Chalk, Rubbed } from "#modules/chalk/shapes.ts";

type Note = Pick<typeof Chalk.Type, "createdAt" | "part" | "strokes" | "text" | "x" | "y"> & { readonly id: number };

// A pass of this window's own wiper has no `rubbedAt`, because it is ahead of what the server has of it.
export interface Rub extends Pick<typeof Rubbed.Type, "beganAt" | "key" | "part" | "points" | "size"> {
	readonly rubbedAt?: (typeof Rubbed.Type)["rubbedAt"];
}
export type RubsOn = ReadonlyMap<number, readonly Rub[]>;

function isSame(one: readonly Rub[], other: readonly Rub[] | undefined) {
	return one.length === other?.length && one.every((rub, index) => rub === other[index]);
}

// Which rubs lie over which chalk: those of its sheet that cross it and began after it did. A list that did not change stays the same one, so that its note is not drawn again.
export function rubsOn(notes: readonly Note[], rubs: readonly Rub[], before: RubsOn = new Map()): RubsOn {
	const placed = rubs.map((rub) => ({ box: boxOf(rub.points), rub }));
	return new Map(
		notes.flatMap((note): [number, readonly Rub[]][] => {
			if (note.strokes === null && note.text === null) {
				return [];
			}
			const { box } = placeOnSheet(note);
			const over = placed
				.filter(
					({ box: { height, left, top, width }, rub }) =>
						rub.part === note.part
						&& rub.beganAt.epochMilliseconds >= note.createdAt.epochMilliseconds
						&& left - rub.size / 2 <= box.left + box.width
						&& left + width + rub.size / 2 >= box.left
						&& top - rub.size / 2 <= box.top + box.height
						&& top + height + rub.size / 2 >= box.top,
				)
				.map(({ rub }) => rub);
			const last = before.get(note.id);
			return over.length === 0 ? [] : [[note.id, last !== undefined && isSame(over, last) ? last : over]];
		}),
	);
}
