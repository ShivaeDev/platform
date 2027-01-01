import { wayOf } from "#client/distance.ts";
import type { Pen } from "#client/pen.ts";
import { type Box, boxOf, placeOnSheet } from "#client/placeOnSheet.ts";
import type { Rub } from "#client/rubsOn.ts";
import { reachOf, type Tool, widthOf } from "#client/tools/toolbox.ts";
import type { Chalk, COLOURS } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type & { readonly swept?: number };
type Point = readonly [number, number];

// How the canvas brings a line or a rub: at once, as somebody draws it, after the creature's flight, away under the janitor, or faded.
type How = "fades" | "goes" | "grows" | "now" | "plays";

export interface Mark {
	readonly at: number;
	readonly box: Box;
	readonly colour: (typeof COLOURS)[number];
	readonly gone: number;
	readonly how: How;
	readonly key: string;
	readonly points: readonly Point[];
	readonly strength: Note["strength"];
	readonly tool: Tool;
	readonly way: number;
	readonly width: number;
}

const known = new WeakMap<object, Pick<Mark, "box" | "points" | "way">>();

function shapeOf(thing: object, reach: number, points: () => readonly Point[]) {
	const last = known.get(thing);
	if (last !== undefined) {
		return last;
	}
	const way = points();
	const { height, left, top, width } = boxOf(way);
	const box = { height: height + 2 * reach, left: left - reach, top: top - reach, width: width + 2 * reach };
	const shape = { box, points: way, way: wayOf(way) };
	known.set(thing, shape);
	return shape;
}

function howOf({ stage, swept = 0 }: Note, isFresh: boolean, replays: boolean): How {
	if (stage === "swept" || swept > 0) {
		return "goes";
	}
	if (stage === "wiped") {
		return "fades";
	}
	const comes = replays ? "plays" : "grows";
	return isFresh ? comes : "now";
}

function goneOf(
	{ stage, swept = 0 }: Pick<Note, "stage" | "swept">,
	strokes: NonNullable<Note["strokes"]>,
	{ points, way }: Pick<Mark, "points" | "way">,
) {
	return stage === "swept" || swept >= strokes.length ? way : wayOf(points.slice(0, strokes.slice(0, swept).flat().length + 1));
}

function lineMark(
	note: Pick<Note, "colour" | "createdAt" | "id" | "part" | "stage" | "strength" | "strokes" | "swept" | "text" | "tool" | "x" | "y">,
	strokes: NonNullable<Note["strokes"]>,
	how: How,
): Mark {
	const { colour, createdAt, id, strength, tool } = note;
	const width = widthOf(tool, strength);
	const shape = shapeOf(strokes, reachOf(tool, strength, width), () => {
		const { x, y } = placeOnSheet(note);
		return strokes.flat().map(([toX, toY]) => [x + toX, y + toY] as const);
	});
	const gone = how === "goes" ? goneOf(note, strokes, shape) : 0;
	return { ...shape, at: createdAt.epochMilliseconds, colour, gone, how, key: `note-${id}`, strength, tool, width };
}

function rubMark({ beganAt, key, points, size, strength, tool }: Rub, how: How): Mark {
	const shape = shapeOf(points, reachOf(tool, strength, size), () => points);
	return { ...shape, at: beganAt.epochMilliseconds, colour: "white", gone: 0, how, key: `rub-${key}`, strength, tool, width: size };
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
		return lineMark({ ...line, createdAt: beganAt, id: key, stage: "drawing", strokes, text: null }, strokes, "now");
	});
	return [...drawn, ...rubs.map((rub) => rubMark(rub, "now"))].toSorted((one, other) => one.at - other.at);
}
