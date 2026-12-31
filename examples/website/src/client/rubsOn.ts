import { type Box, boxOf, placeOnSheet } from "#client/placeOnSheet.ts";
import type { Chalk, Rubbed } from "#modules/chalk/shapes.ts";

type Note = Pick<typeof Chalk.Type, "createdAt" | "part" | "strokes" | "text" | "x" | "y"> & { readonly id: number };

// A pass of this window's own wiper has no `rubbedAt`, because it is ahead of what the server has of it.
export interface Rub extends Pick<typeof Rubbed.Type, "beganAt" | "key" | "part" | "points" | "size" | "strength" | "tool"> {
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

function lies(rub: Rub, note: Note) {
	const isOver = note.strokes !== null || note.text !== null;
	return (
		isOver
		&& rub.part === note.part
		&& rub.beganAt.epochMilliseconds >= note.createdAt.epochMilliseconds
		&& crosses(
			boxFor(note, () => placeOnSheet(note).box),
			boxFor(rub.points, () => boxOf(rub.points)),
			rub.size / 2,
		)
	);
}

// Which rubs lie over which chalk: those of its sheet that cross it and began after it did. A list that did not change stays the same one, so that its note is not drawn again. A move of the wiper changes only its latest rub, which `withRub` adds.
export function rubsOn(notes: readonly Note[], rubs: readonly Rub[], before: RubsOn = new Map()): RubsOn {
	const found = new Map<number, readonly Rub[]>();
	for (const note of notes) {
		const over = rubs.filter((rub) => lies(rub, note));
		const last = before.get(note.id);
		if (over.length > 0) {
			found.set(note.id, last !== undefined && isSame(over, last) ? last : over);
		}
	}
	return found;
}

export function withRub(before: RubsOn, notes: readonly Note[], rub: Rub): RubsOn {
	const over = notes.filter((note) => lies(rub, note));
	return new Map([...before, ...over.map(({ id }) => [id, [...(before.get(id) ?? []).filter(({ key }) => key !== rub.key), rub]] as const)]);
}
