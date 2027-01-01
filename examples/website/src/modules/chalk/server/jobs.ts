import { DateTime, Effect, Option, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import type { Note } from "#modules/chalk/model.ts";
import { NOTE_LIFETIME_SECONDS } from "#modules/chalk/noteLifetime.ts";
import { isAllowedText } from "#modules/chalk/server/isAllowedText.ts";
import { LineRepository, NoteRepository } from "#modules/chalk/server/repositories.ts";

const NoteId = Schema.Struct({ id: Schema.Int });
const Sweep = Schema.Struct({ ...NoteId.fields, pieceCount: Schema.optional(Schema.Int) });

export const CheckTextQueue = defineQueue({ name: "check", schema: NoteId });
export const SweepNoteQueue = defineQueue({ name: "sweep", schema: Sweep });

const publishOrRefuse = Effect.fn("Chalk.publishOrRefuse")(function* ({ id, text, userId }: Note) {
	const notes = yield* NoteRepository;
	const decidedAt = yield* DateTime.now;
	if (isAllowedText(text ?? "")) {
		yield* notes.update({ id, liveAt: decidedAt, stage: "live", userId }, { columns: ["liveAt", "stage"] });
		yield* SweepNoteQueue.enqueue({ id }, { startAfter: NOTE_LIFETIME_SECONDS });
	} else {
		yield* notes.update({ endedAt: decidedAt, id, stage: "refused", userId }, { columns: ["endedAt", "stage"] });
	}
}, transact());

// Checks a text that a visitor wrote before others can read it. "checking" is saved on its own first, because the page shows each stage live.
export const checkText = CheckTextQueue.handle(
	Effect.fn("Chalk.checkText")(function* ({ id }) {
		const notes = yield* NoteRepository;
		const note = yield* notes.findOne({ where: { id, stage: { in: ["waiting", "checking"] }, userId: anyone } });
		if (Option.isSome(note)) {
			const { userId } = note.value;
			yield* notes.update({ checkedAt: yield* DateTime.now, id, stage: "checking", userId }, { columns: ["checkedAt", "stage"] });
			yield* publishOrRefuse(note.value);
		}
	}),
);

const sweepPieces = Effect.fn("Chalk.sweepPieces")(function* (noteId: number, pieceCount: number) {
	const lines = yield* LineRepository;
	const line = yield* lines.findById(noteId);
	const sweptPieces = Math.max(pieceCount, line.sweptPieces);
	yield* lines.update({ noteId, sweptPieces, updatedAt: yield* DateTime.now }, { columns: ["sweptPieces", "updatedAt"] });
	return { isLineSwept: sweptPieces >= line.pieces.length };
});

// The janitor, who removes chalk 15 minutes after it was drawn. A note is a text or a line. A text has one job without a `pieceCount` and goes as a
// whole. A line is saved in pieces and each piece has its own job: the job of piece 3 has the `pieceCount` 3 and makes sure that the first 3 are
// gone, whatever order the jobs run in, and the job of the last piece ends the note.
export const sweepNote = SweepNoteQueue.handle(
	Effect.fn("Chalk.sweepNote")(function* ({ id, pieceCount }) {
		const notes = yield* NoteRepository;
		const note = yield* notes.findOne({ where: { id, stage: { in: ["drawing", "live"] }, userId: anyone } });
		if (Option.isNone(note)) {
			return;
		}
		const isWholeNoteSwept = pieceCount === undefined || (yield* sweepPieces(id, pieceCount)).isLineSwept;
		if (isWholeNoteSwept) {
			const { userId } = note.value;
			yield* notes.update({ endedAt: yield* DateTime.now, id, stage: "swept", userId }, { columns: ["endedAt", "stage"] });
		}
	}, transact()),
);
