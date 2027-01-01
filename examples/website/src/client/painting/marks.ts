import type { DrawingState } from "#client/DrawingState.ts";
import { pathLength } from "#client/pathMath.ts";
import { type Box, boundingBox, placeOnSheet } from "#client/placeOnSheet.ts";
import { paintMargin, type Tool, toolWidth } from "#client/tools/toolbox.ts";
import type { ShownWiperPath } from "#client/wiperPathsByNote.ts";
import type { COLOURS, PublicNote } from "#modules/chalk/shapes.ts";

type Note = typeof PublicNote.Type & { readonly sweptPieces?: number };
type LineNote = Pick<Note, "colour" | "createdAt" | "id" | "sheet" | "stage" | "strength" | "sweptPieces" | "text" | "tool" | "x" | "y">;
type Pieces = NonNullable<Note["pieces"]>;
type Point = readonly [number, number];

// A line or a wiper path as the canvas paints it, in thousandths of the width of its sheet, a region of the page. It can `grow` while somebody draws
// it, or `write` itself in the replay of the day, once the creature (the avatar) of its visitor has flown in. A line is saved in pieces of half a
// second. The janitor, a background job, takes old pieces away from its start in a `sweep`, and "swept" means that it took all of them. A visitor can
// also wipe a whole line, which makes it `fade`.
export interface Mark {
	readonly animation: "fade" | "grow" | "none" | "sweep" | "write";
	readonly beganAtMs: number;
	readonly box: Box;
	readonly colour: (typeof COLOURS)[number];
	readonly key: string;
	readonly points: readonly Point[];
	readonly strength: Note["strength"];
	readonly sweptLength: number;
	readonly tool: Tool;
	readonly totalLength: number;
	readonly width: number;
}

type Shape = Pick<Mark, "box" | "points" | "totalLength">;

const shapeCache = new WeakMap<Pieces | readonly Point[], Shape>();

function cachedShape(cacheKey: Pieces | readonly Point[], margin: number, pointsOnSheet: () => readonly Point[]): Shape {
	const cached = shapeCache.get(cacheKey);
	if (cached !== undefined) {
		return cached;
	}
	const points = pointsOnSheet();
	const { height, left, top, width } = boundingBox(points);
	const box = { height: height + 2 * margin, left: left - margin, top: top - margin, width: width + 2 * margin };
	const shape = { box, points, totalLength: pathLength(points) };
	shapeCache.set(cacheKey, shape);
	return shape;
}

function lineAnimation({ stage, sweptPieces = 0 }: Note, isFresh: boolean, isReplay: boolean): Mark["animation"] {
	if (stage === "swept" || sweptPieces > 0) {
		return "sweep";
	}
	if (stage === "wiped") {
		return "fade";
	}
	const entrance = isReplay ? "write" : "grow";
	return isFresh ? entrance : "none";
}

function lengthOfSweptPieces({ stage, sweptPieces = 0 }: LineNote, pieces: Pieces, { points, totalLength }: Shape) {
	if (stage === "swept" || sweptPieces >= pieces.length) {
		return totalLength;
	}
	const sweptPointCount = pieces.slice(0, sweptPieces).flat().length;
	return pathLength(points.slice(0, sweptPointCount + 1));
}

function lineMark(note: LineNote, pieces: Pieces, animation: Mark["animation"]): Mark {
	const { colour, createdAt, id, strength, tool } = note;
	const width = toolWidth(tool, strength);
	const shape = cachedShape(pieces, paintMargin(tool, strength, width), () => {
		const start = placeOnSheet({ ...note, pieces });
		return pieces.flat().map(([x, y]) => [start.x + x, start.y + y] as const);
	});
	const sweptLength = animation === "sweep" ? lengthOfSweptPieces(note, pieces, shape) : 0;
	return { ...shape, animation, beganAtMs: createdAt.epochMilliseconds, colour, key: `line-${id}`, strength, sweptLength, tool, width };
}

function wiperPathMark({ beganAt, key, points, size, strength, tool }: ShownWiperPath, animation: Mark["animation"]): Mark {
	return {
		...cachedShape(points, paintMargin(tool, strength, size), () => points),
		animation,
		beganAtMs: beganAt.epochMilliseconds,
		colour: "white",
		key: `wiper-path-${key}`,
		strength,
		sweptLength: 0,
		tool,
		width: size,
	};
}

// A wiper path erases only the chalk that lay there before it, so marks are painted in the order in which they began.
function inPaintingOrder(marks: readonly Mark[]) {
	return marks.toSorted((mark, other) => mark.beganAtMs - other.beganAtMs);
}

interface ChalkOfSheet {
	readonly isFresh: (note: Note) => boolean;
	readonly isReplay: boolean;
	readonly notes: readonly Note[];
	readonly openedAtMs: number;
	readonly wiperPaths: readonly ShownWiperPath[];
}

export function marksFromNotes({ isFresh, notes, openedAtMs, isReplay, wiperPaths }: ChalkOfSheet): readonly Mark[] {
	const lineMarks = notes.flatMap((note) =>
		note.pieces === null ? [] : [lineMark(note, note.pieces, lineAnimation(note, isFresh(note), isReplay))],
	);
	const wiperPathMarks = wiperPaths.map((path) => {
		const isNew = path.savedAt !== undefined && path.savedAt.epochMilliseconds > openedAtMs;
		return wiperPathMark(path, isNew ? "grow" : "none");
	});
	return inPaintingOrder([...lineMarks, ...wiperPathMarks]);
}

export function marksFromOwnLines(lines: (typeof DrawingState.Type)["lines"], wiperPaths: readonly ShownWiperPath[]): readonly Mark[] {
	const lineMarks = lines.map(({ beganAt, key, points, ...line }) =>
		lineMark({ ...line, createdAt: beganAt, id: key, stage: "drawing", text: null }, [points], "none"),
	);
	return inPaintingOrder([...lineMarks, ...wiperPaths.map((path) => wiperPathMark(path, "none"))]);
}
