import { type DrawingState as DrawingStateSchema, findPieceBeingSaved, MIN_LINE_POINTS } from "#client/DrawingState.ts";
import { type LineUpdate, MAX_LINES_PER_SAVE } from "#modules/chalk/shapes.ts";

type DrawingState = typeof DrawingStateSchema.Type;
type Line = DrawingState["lines"][number];

function hasSomethingToSave({ isBeingDrawn, isLastPieceSaved, points, savedPointCount }: Line) {
	const hasNewPoints = points.length > savedPointCount;
	return !isLastPieceSaved && points.length >= MIN_LINE_POINTS && (hasNewPoints || !isBeingDrawn);
}

// The server keeps each drawn line as a note. A line is saved while it is drawn, each time only its new points, which are one piece of it. One save
// runs at a time and takes the new points of all lines, so many quick lines don't queue up. When the visitor's rate limit is used up, every line ends
// at the last piece that was sent.
export function nextLineSave({ lines, piecesBeingSaved }: DrawingState) {
	const linesToSave = lines.filter(hasSomethingToSave).slice(0, MAX_LINES_PER_SAVE);
	if (piecesBeingSaved !== null || linesToSave.length === 0) {
		return undefined;
	}
	return {
		lines: linesToSave.map(
			({ beganAt, colour, isBeingDrawn, noteId, points, savedPointCount, sheet, strength, tool, x, y }): typeof LineUpdate.Type => ({
				beganAt,
				colour,
				done: !isBeingDrawn,
				noteId,
				piece: points.slice(savedPointCount),
				sheet,
				strength,
				tool,
				x,
				y,
			}),
		),
		piecesBeingSaved: linesToSave.map(({ isBeingDrawn, key, points }) => ({
			isLastPiece: !isBeingDrawn,
			lineKey: key,
			pointCountAfterSave: points.length,
		})),
	};
}

// `noteIds` has the id of each line of the save, in the same order. `finishedOwnNoteIds` are the lines that the page already shows from the server's
// copy, so they leave this window's own lines once their last piece is saved. The newest line stays, because a tap that follows is compared with it
// to see whether it is the dot of an i.
export function applyLinesSaved(drawing: DrawingState, noteIds: readonly number[], finishedOwnNoteIds: readonly number[]): DrawingState {
	const lines = drawing.lines
		.filter((line, index) => {
			const isOnBoard = line.noteId !== null && finishedOwnNoteIds.includes(line.noteId);
			return index === drawing.lines.length - 1 || !line.isLastPieceSaved || !isOnBoard;
		})
		.map((line) => {
			const index = drawing.piecesBeingSaved?.findIndex(({ lineKey }) => lineKey === line.key) ?? -1;
			const [piece, noteId] = [drawing.piecesBeingSaved?.[index], noteIds[index]];
			if (piece === undefined || noteId === undefined) {
				return line;
			}
			return {
				...line,
				isLastPieceSaved: piece.isLastPiece,
				noteId,
				savedPieceCount: line.savedPieceCount + 1,
				savedPointCount: piece.pointCountAfterSave,
			};
		});
	return { ...drawing, lines, piecesBeingSaved: null };
}

export function dropRefusedLines(drawing: DrawingState): DrawingState {
	return { ...drawing, lines: drawing.lines.filter(({ key }) => findPieceBeingSaved(drawing, key) === undefined), piecesBeingSaved: null };
}

export function endLinesAtLastSentPiece(drawing: DrawingState): DrawingState {
	const lines = drawing.lines.flatMap((line) => {
		const sentPointCount = findPieceBeingSaved(drawing, line.key)?.pointCountAfterSave ?? line.savedPointCount;
		return sentPointCount === 0 ? [] : [{ ...line, isBeingDrawn: false, points: line.points.slice(0, sentPointCount) }];
	});
	return { ...drawing, canDotLastLine: false, lines };
}
