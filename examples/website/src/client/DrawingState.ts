import { Schema } from "effect";
import { isDotOfLine } from "#client/isDotOfLine.ts";
import type { ChalkTouch } from "#client/trackChalkPointer.ts";
import { Brush, MAX_PIECES_PER_LINE, Placement } from "#modules/chalk/shapes.ts";

const Line = Schema.Struct({
	...Placement.fields,
	...Brush.fields,
	beganAt: Schema.DateTimeUtc,
	isBeingDrawn: Schema.Boolean,
	isLastPieceSaved: Schema.Boolean,
	key: Schema.Int,
	noteId: Schema.NullOr(Schema.Int),
	points: Schema.Array(Schema.Tuple([Schema.Int, Schema.Int])),
	savedPieceCount: Schema.Int,
	savedPointCount: Schema.Int,
	yInWidthUnits: Schema.Int,
});

// What this window's visitor is drawing on one sheet, a region of the page. Everything in chalk on the page is a note: a drawn line or a text. A line
// stays in `lines` until the copy on the server is shown instead, and `noteEditorPlacement` is where the form to write a text is open. A line begins
// at `x` and `y`, thousandths of the sheet's width and height, and may lie outside the sheet. Its points count from there in thousandths of the
// width, so it keeps its start as `yInWidthUnits` too. Each save sends the new points of a line as one piece. The server answers the first one with
// the line's `noteId`; `key` counts the lines of this window.
export const DrawingState = Schema.Struct({
	canDotLastLine: Schema.Boolean,
	lineCount: Schema.Int,
	lines: Schema.Array(Line),
	noteEditorPlacement: Schema.NullOr(Placement),
	piecesBeingSaved: Schema.NullOr(Schema.Array(Schema.Struct({ isLastPiece: Schema.Boolean, lineKey: Schema.Int, pointCountAfterSave: Schema.Int }))),
});

type Line = typeof Line.Type;
type DrawingState = typeof DrawingState.Type;
type LineStyle = Pick<Line, "colour" | "sheet" | "strength" | "tool">;

export const NOTHING_DRAWN: DrawingState = { canDotLastLine: false, lineCount: 0, lines: [], noteEditorPlacement: null, piecesBeingSaved: null };

export const MIN_LINE_POINTS = 3;
const MAX_LINE_POINTS = 1500;
const PIECES_KEPT_FREE_TO_END_LINE = 2;
const MIN_START_POSITION = -4000;
const MAX_START_POSITION = 5000;
const DOT_POINTS = [
	[2, 1],
	[0, 0],
] as const;

function clampStartPosition(value: number) {
	return Math.max(MIN_START_POSITION, Math.min(MAX_START_POSITION, value));
}

function startLine(
	drawing: DrawingState,
	{ colour, sheet, strength, tool }: LineStyle,
	{ at, x, yInHeightUnits, yInWidthUnits }: ChalkTouch,
): DrawingState {
	const line: Line = {
		beganAt: at,
		colour,
		isBeingDrawn: true,
		isLastPieceSaved: false,
		key: drawing.lineCount,
		noteId: null,
		points: [[0, 0]],
		savedPieceCount: 0,
		savedPointCount: 0,
		sheet,
		strength,
		tool,
		x: clampStartPosition(x),
		y: clampStartPosition(yInHeightUnits),
		yInWidthUnits,
	};
	return { ...drawing, lineCount: drawing.lineCount + 1, lines: [...drawing.lines, line], noteEditorPlacement: null };
}

function changeLine(drawing: DrawingState, key: number, change: Partial<Line>): DrawingState {
	return { ...drawing, lines: drawing.lines.map((line) => (line.key === key ? { ...line, ...change } : line)) };
}

function removeLine(drawing: DrawingState, key: number): DrawingState {
	return { ...drawing, lines: drawing.lines.filter((line) => line.key !== key) };
}

export function findPieceBeingSaved({ piecesBeingSaved }: DrawingState, key: number) {
	return piecesBeingSaved?.find(({ lineKey }) => lineKey === key);
}

function isFull({ points, savedPieceCount }: Line) {
	return points.length >= MAX_LINE_POINTS || savedPieceCount >= MAX_PIECES_PER_LINE - PIECES_KEPT_FREE_TO_END_LINE;
}

function extendLine(drawing: DrawingState, line: Line, touch: ChalkTouch): DrawingState {
	const points = [...line.points, [touch.x - line.x, touch.yInWidthUnits - line.yInWidthUnits] as const];
	return isFull(line)
		? startLine(changeLine(drawing, line.key, { isBeingDrawn: false, points }), line, touch)
		: changeLine(drawing, line.key, { points });
}

function endLine(drawing: DrawingState, line: Line, phase: ChalkTouch["phase"]): DrawingState {
	const { colour, key, noteId, points, sheet, tool, x, y } = line;
	const isSent = noteId !== null || findPieceBeingSaved(drawing, key) !== undefined;
	if (points.length >= MIN_LINE_POINTS && (phase !== "cancelled" || isSent)) {
		return { ...changeLine(drawing, key, { isBeingDrawn: false }), canDotLastLine: phase !== "leftSheet" };
	}
	const isTap = phase === "up";
	const canWriteText = tool === "chalk" || tool === "pencil";
	const previousLine = drawing.canDotLastLine ? drawing.lines.at(-2) : undefined;
	if (isTap && (!canWriteText || isDotOfLine(line, previousLine))) {
		return changeLine(drawing, key, { isBeingDrawn: false, points: [...points, ...DOT_POINTS] });
	}
	return { ...removeLine(drawing, key), canDotLastLine: false, noteEditorPlacement: isTap ? { colour, sheet, x, y } : null };
}

// Three points or more make a line. One that grows too long goes on as a new line, early enough that the server, which limits the pieces of a line,
// still takes the piece being saved and the last one. A tap with chalk or pencil opens the note editor, except close to the line just drawn
// (`canDotLastLine`), where it is the dot of an i. A tap with another tool leaves a dot too. When the browser takes a touch to scroll the page
// ("cancelled"), a line that is not sent yet disappears. An empty bucket means that the visitor's rate limit is used up, which stops all drawing.
export function applyTouch(drawing: DrawingState, style: LineStyle & { readonly isBucketEmpty: boolean }, touch: ChalkTouch): DrawingState {
	if (touch.phase === "downElsewhere") {
		return { ...drawing, canDotLastLine: false, noteEditorPlacement: null };
	}
	if (style.isBucketEmpty) {
		return drawing;
	}
	if (touch.phase === "down") {
		return startLine(drawing, style, touch);
	}
	const line = drawing.lines.find(({ isBeingDrawn }) => isBeingDrawn);
	if (line === undefined) {
		return drawing;
	}
	return touch.phase === "move" ? extendLine(drawing, line, touch) : endLine(drawing, line, touch.phase);
}
