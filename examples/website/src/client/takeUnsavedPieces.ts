import { type DrawingState as DrawingStateSchema, isBeingSaved, MIN_LINE_POINTS } from "#client/DrawingState.ts";
import { type LineUpdate, MAX_LINES_PER_SAVE } from "#modules/chalk/shapes.ts";

type DrawingState = typeof DrawingStateSchema.Type;
type Line = DrawingState["lines"][number];

function hasSomethingToSave({ isBeingDrawn, isLastPieceSaved, points, savedPointCount }: Line) {
	const hasNewPoints = points.length > savedPointCount;
	return !isLastPieceSaved && points.length >= MIN_LINE_POINTS && (hasNewPoints || !isBeingDrawn);
}

function toLineUpdate({ beganAt, colour, isBeingDrawn, noteId, points, savedPointCount, sheet, strength, tool, x, y }: Line): typeof LineUpdate.Type {
	return { beganAt, colour, done: !isBeingDrawn, noteId, piece: points.slice(savedPointCount), sheet, strength, tool, x, y };
}

// The server keeps each drawn line as a note. A line is saved while it is drawn, each time only its new points, which are one piece of it. One save
// runs at a time and takes the new points of all lines, so many quick lines don't queue up. This takes the `lines` to send out of the `drawing` and
// returns both, the drawing with those lines marked as being saved, or nothing while a save is running or no point is new.
export function takeUnsavedPieces(drawing: DrawingState) {
	const linesToSave = drawing.lines.filter(hasSomethingToSave).slice(0, MAX_LINES_PER_SAVE);
	if (linesToSave.length === 0 || drawing.lines.some(isBeingSaved)) {
		return undefined;
	}
	const lines = drawing.lines.map((line) => {
		const pieceBeingSaved = { isLastPiece: !line.isBeingDrawn, pointCountAfterSave: line.points.length };
		return linesToSave.includes(line) ? { ...line, pieceBeingSaved } : line;
	});
	return { drawing: { ...drawing, lines }, lines: linesToSave.map(toLineUpdate) };
}

// `noteIds` has the id of each line of the save, in the same order. `ownNoteIdsOnBoard` are the lines that the page already shows from the server's
// copy. Once the last piece of such a line is saved, it is removed from this window's `drawing`, so that nothing is drawn twice. The newest line stays,
// because a tap close to it is the dot of an i.
export function applyLinesSaved(drawing: DrawingState, noteIds: readonly number[], ownNoteIdsOnBoard: readonly number[]): DrawingState {
	const savedLines = drawing.lines.filter(isBeingSaved);
	const lines = drawing.lines
		.filter((line) => {
			const isOnBoard = line.noteId !== null && ownNoteIdsOnBoard.includes(line.noteId);
			return line === drawing.lines.at(-1) || !line.isLastPieceSaved || !isOnBoard;
		})
		.map((line) => {
			const noteId = noteIds[savedLines.indexOf(line)];
			if (line.pieceBeingSaved === null || noteId === undefined) {
				return line;
			}
			const { isLastPiece, pointCountAfterSave } = line.pieceBeingSaved;
			return { ...line, isLastPieceSaved: isLastPiece, noteId, pieceBeingSaved: null, savedPointCount: pointCountAfterSave };
		});
	return { ...drawing, lines };
}

export function dropRefusedLines(drawing: DrawingState): DrawingState {
	return { ...drawing, lines: drawing.lines.filter((line) => !isBeingSaved(line)) };
}

export function dropPointsTheServerRefuses(drawing: DrawingState): DrawingState {
	const lines = drawing.lines.flatMap((line) => {
		const sentPointCount = line.pieceBeingSaved?.pointCountAfterSave ?? line.savedPointCount;
		return sentPointCount === 0 ? [] : [{ ...line, isBeingDrawn: false, points: line.points.slice(0, sentPointCount) }];
	});
	return { ...drawing, canDotLastLine: false, lines };
}
