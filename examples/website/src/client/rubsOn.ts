import { type Box, boxOf, placeOnSheet } from "#client/placeOnSheet.ts";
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

function crosses(chalk: Box, { height, left, top, width }: Box, reach: number) {
	return (
		left - reach <= chalk.left + chalk.width
		&& left + width + reach >= chalk.left
		&& top - reach <= chalk.top + chalk.height
		&& top + height + reach >= chalk.top
	);
}

const boxes = new WeakMap<object, Box>();

function boxFor(thing: object, measures: () => Box) {
	const box = boxes.get(thing) ?? measures();
	boxes.set(thing, box);
	return box;
}

// Which rubs lie over which chalk: those of its sheet that cross it and began after it did. A list that did not change stays the same one, so that its note is not drawn again. The boxes are kept, because each move of the wiper asks for all of them.
export function rubsOn(notes: readonly Note[], rubs: readonly Rub[], before: RubsOn = new Map()): RubsOn {
	const placed = rubs.map((rub) => ({ box: boxFor(rub.points, () => boxOf(rub.points)), rub }));
	const found = new Map<number, readonly Rub[]>();
	for (const note of notes) {
		const box = boxFor(note, () => placeOnSheet(note).box);
		const over = placed
			.filter(({ box: at, rub }) => rub.part === note.part && crosses(box, at, rub.size / 2))
			.filter(({ rub }) => rub.beganAt.epochMilliseconds >= note.createdAt.epochMilliseconds)
			.map(({ rub }) => rub);
		const last = before.get(note.id);
		if (over.length > 0 && (note.strokes !== null || note.text !== null)) {
			found.set(note.id, last !== undefined && isSame(over, last) ? last : over);
		}
	}
	return found;
}
