import { Schema } from "effect";
import { LinesInProgress, PublicNote, SavedWiperPath } from "#modules/chalk/shapes.ts";

type Note = typeof PublicNote.Type;

export type LiveNote = Note & { readonly sweptPieces?: number };

const AnswerStats = Schema.Struct({ answeredAtMs: Schema.Number, newestSaveAtMs: Schema.Number, sqlStatementCount: Schema.Number });
type AnswerStats = typeof AnswerStats.Type;

// What this window has read of the chalkboard so far, from several live queries; `hasLoaded` says that all of them have answered. While
// `isFull`, more people are here than the server can keep up to date, and this window reads nothing until somebody leaves. A note is one text
// or one drawn line in chalk. Its `stage` is "drawing" until a line is finished, then "live", and "swept" or "wiped" once it was removed. `lines`
// adds to notes what changes while they are drawn or removed: a piece is what was drawn in half a second, and `sweptPieces` counts the oldest pieces,
// still in `pieces`, that the janitor has removed, a job on the server that cleans up old chalk. A wiper path is one stroke of an eraser.
// `answerStats` has for each query the server's time, its newest save, and how many SQL statements the server has run since it started, which the
// page displays.
export const BoardData = Schema.toType(
	Schema.Struct({
		answerStats: Schema.Array(AnswerStats),
		hasLoaded: Schema.Boolean,
		isFull: Schema.Boolean,
		lines: LinesInProgress.fields.lines,
		notes: Schema.Array(PublicNote),
		wiperPaths: Schema.Array(SavedWiperPath),
	}),
);
export type BoardData = typeof BoardData.Type;

type Answer = Omit<AnswerStats, "newestSaveAtMs"> & Partial<Pick<BoardData, "lines" | "notes" | "wiperPaths">>;

export function statsOfAnswer({ answeredAtMs, lines = [], notes = [], sqlStatementCount, wiperPaths = [] }: Answer): AnswerStats {
	const readableTexts = notes.filter(({ text }) => text !== null);
	const savedAt = [...lines.map((line) => line.updatedAt), ...readableTexts.map((text) => text.createdAt), ...wiperPaths.map((path) => path.savedAt)];
	return { answeredAtMs, newestSaveAtMs: Math.max(0, ...savedAt.map(({ epochMilliseconds }) => epochMilliseconds)), sqlStatementCount };
}

export function notesWithSavedPieces({ lines, notes }: Pick<BoardData, "lines" | "notes">): readonly LiveNote[] {
	const linesByNote = new Map(lines.map((line) => [line.noteId, line]));
	return notes.map((note) => {
		const line = linesByNote.get(note.id);
		if (line === undefined) {
			return note;
		}
		return { ...note, pieces: note.stage === "drawing" ? line.pieces : note.pieces, sweptPieces: line.sweptPieces };
	});
}

// A window recognises its own notes by two kinds of keys: the time at which it began a line, which it knows at once, and the id that the server gives
// the note later. A time in milliseconds is far larger than any id, so both fit in one list. While the visitor draws, the page shows the line
// straight from their pointer and hides the saved copy, which lags behind.
export function isOwnNote(ownNoteKeys: readonly number[]) {
	return ({ createdAt, id }: Pick<Note, "createdAt" | "id">) => ownNoteKeys.includes(id) || ownNoteKeys.includes(createdAt.epochMilliseconds);
}

export function hideUnfinishedOwnLines(notes: readonly LiveNote[], ownNoteKeys: readonly number[]) {
	const isOwn = isOwnNote(ownNoteKeys);
	return notes.filter((note) => note.stage !== "drawing" || !isOwn(note));
}

export function ownNoteIdsOnBoard(notes: readonly LiveNote[], ownNoteKeys: readonly number[]) {
	return notes
		.filter(isOwnNote(ownNoteKeys))
		.filter(({ stage }) => stage !== "drawing")
		.map(({ id }) => id);
}

export function findNewestSave({ answerStats }: BoardData): AnswerStats {
	const noAnswer = { answeredAtMs: 0, newestSaveAtMs: 0, sqlStatementCount: 0 };
	return answerStats.reduce((newest, answer) => (answer.newestSaveAtMs > newest.newestSaveAtMs ? answer : newest), noAnswer);
}
