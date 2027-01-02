import { DateTime, Effect, Option } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { NOTE_LIFETIME_SECONDS } from "#modules/chalk/noteLifetime.ts";
import { correctStartTime } from "#modules/chalk/server/correctStartTime.ts";
import { countAgainstRateLimit } from "#modules/chalk/server/countAgainstRateLimit.ts";
import { insertNote } from "#modules/chalk/server/insertNote.ts";
import { SweepNoteQueue } from "#modules/chalk/server/jobs.ts";
import { LineRepository, NoteRepository } from "#modules/chalk/server/repositories.ts";
import { drawBatchAttributes, startLineAttributes } from "#modules/chalk/server/visitorSpanAttributes.ts";
import { type LineUpdate, LineUpdates, MAX_PIECES_PER_LINE } from "#modules/chalk/shapes.ts";

type Update = typeof LineUpdate.Type;

// Every piece has its own job, so a line disappears in the order in which it was drawn. `pieceCount` is how many pieces the line had when
// this one was saved, and the job makes sure that they are all gone.
function enqueueSweep(noteId: number, pieceCount: number) {
	return SweepNoteQueue.enqueue({ id: noteId, pieceCount }, { startAfter: NOTE_LIFETIME_SECONDS });
}

const startLine = Effect.fn("Chalk.startLine")(function* (update: Update, savedAt: DateTime.Utc) {
	yield* Effect.annotateCurrentSpan(startLineAttributes(update));
	const { beganAt, done, noteId: _noteId, piece, ...placementAndBrush } = update;
	const lines = yield* LineRepository;
	const pieces = [piece];
	const { id: noteId } = yield* insertNote({
		...placementAndBrush,
		createdAt: correctStartTime(beganAt, savedAt),
		liveAt: done ? savedAt : null,
		pieces: done ? pieces : null,
		stage: done ? "live" : "drawing",
		text: null,
	});
	yield* lines.insert({ done, noteId, pieces, sweptPieces: 0, updatedAt: savedAt });
	yield* enqueueSweep(noteId, pieces.length);
	return noteId;
});

const continueLine = Effect.fn("Chalk.continueLine")(function* (noteId: number, { done, piece }: Update, savedAt: DateTime.Utc) {
	const { id: userId } = yield* SessionUser;
	const notes = yield* NoteRepository;
	const lines = yield* LineRepository;
	const note = yield* notes.findOne({ where: { id: noteId, stage: "drawing", userId } });
	const line = yield* lines.findOne({ where: { noteId } });
	if (Option.isNone(note) || Option.isNone(line)) {
		return yield* new NotFound({ message: "This line is gone. Start a new one." });
	}
	const { pieces: savedPieces, sweptPieces } = line.value;
	const addsPiece = piece.length > 0 && savedPieces.length < MAX_PIECES_PER_LINE;
	const pieces = addsPiece ? [...savedPieces, piece] : savedPieces;
	yield* lines.update({ done, noteId, pieces, sweptPieces, updatedAt: savedAt });
	if (addsPiece) {
		yield* enqueueSweep(noteId, pieces.length);
	}
	if (done) {
		yield* notes.update({ id: noteId, liveAt: savedAt, pieces, stage: "live", userId }, { columns: ["liveAt", "stage", "pieces"] });
	}
	return noteId;
});

// The browser saves a line piece by piece while the visitor draws it, and each request takes one save from their rate limit. Everything in chalk is a
// note, a text or a line. The first piece creates the note, later ones extend its row in `lines`, and when the line is done, all pieces are copied to
// the note, which is then "live". The last request may have no new points and only say `done`. A line with the most pieces it can have ignores
// further ones.
export const DrawLines = command("drawLines", {
	payload: LineUpdates,
	*run({ lines }) {
		yield* Effect.annotateCurrentSpan(drawBatchAttributes(lines));
		const savedAt = yield* DateTime.now;
		const { savesLeft } = yield* countAgainstRateLimit;
		const noteIds = yield* Effect.forEach(lines, (line) =>
			line.noteId === null ? startLine(line, savedAt) : continueLine(line.noteId, line, savedAt),
		).pipe(transact());
		return { noteIds, savesLeft };
	},
});
