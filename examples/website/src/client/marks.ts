import { wayOf } from "#client/distance.ts";
import type { Pen } from "#client/pen.ts";
import { type Box, boxOf, placeOnSheet } from "#client/placeOnSheet.ts";
import type { Rub } from "#client/rubsOn.ts";
import type { CHALKS, Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;
type Point = readonly [number, number];

// How the canvas brings a line or a rub: at once, as somebody draws it, after the creature's flight, away under the janitor, or faded.
type How = "fades" | "goes" | "grows" | "now" | "plays";

export interface Mark {
	readonly at: number;
	readonly box: Box;
	readonly colour: (typeof CHALKS)[number] | null;
	readonly how: How;
	readonly key: string;
	readonly points: readonly Point[];
	readonly way: number;
	readonly width: number;
}

const CHALK = 8;
const known = new WeakMap<object, Pick<Mark, "box" | "points" | "way">>();

function shapeOf(thing: object, points: () => readonly Point[]) {
	const last = known.get(thing);
	if (last !== undefined) {
		return last;
	}
	const way = points();
	const shape = { box: boxOf(way), points: way, way: wayOf(way) };
	known.set(thing, shape);
	return shape;
}

function howOf({ stage }: Note, isFresh: boolean, replays: boolean): How {
	if (stage === "swept") {
		return "goes";
	}
	if (stage === "wiped") {
		return "fades";
	}
	const comes = replays ? "plays" : "grows";
	return isFresh ? comes : "now";
}

function lineMark(
	note: Pick<Note, "colour" | "createdAt" | "id" | "part" | "strokes" | "text" | "x" | "y">,
	strokes: NonNullable<Note["strokes"]>,
	how: How,
): Mark {
	const { colour, createdAt, id } = note;
	const shape = shapeOf(strokes, () => {
		const { x, y } = placeOnSheet(note);
		return strokes.flat().map(([toX, toY]) => [x + toX, y + toY] as const);
	});
	return { ...shape, at: createdAt.epochMilliseconds, colour, how, key: `note-${id}`, width: CHALK };
}

function rubMark({ beganAt, key, points, size }: Rub, how: How): Mark {
	const shape = shapeOf(points, () => points);
	return { ...shape, at: beganAt.epochMilliseconds, colour: null, how, key: `rub-${key}`, width: size };
}

interface Drawn {
	readonly isFresh: (note: Note) => boolean;
	readonly notes: readonly Note[];
	readonly openedAt: number;
	readonly replays: boolean;
	readonly wiped: readonly Rub[];
}

// The lines of a sheet and the rubs over them in the order in which they began, so that a rub takes only the chalk that lay there before it.
export function marksOf({ isFresh, notes, openedAt, replays, wiped }: Drawn): readonly Mark[] {
	const lines = notes.flatMap((note) => (note.strokes === null ? [] : [lineMark(note, note.strokes, howOf(note, isFresh(note), replays))]));
	const rubs = wiped.map((rub) => rubMark(rub, (rub.rubbedAt?.epochMilliseconds ?? 0) > openedAt ? "grows" : "now"));
	return [...lines, ...rubs].toSorted((one, other) => one.at - other.at);
}

export function ownMarks(lines: (typeof Pen.Type)["lines"], rubs: readonly Rub[]): readonly Mark[] {
	const drawn = lines.map(({ beganAt, key, points, ...line }) => {
		const strokes = [points];
		return lineMark({ ...line, createdAt: beganAt, id: key, strokes, text: null }, strokes, "now");
	});
	return [...drawn, ...rubs.map((rub) => rubMark(rub, "now"))].toSorted((one, other) => one.at - other.at);
}
