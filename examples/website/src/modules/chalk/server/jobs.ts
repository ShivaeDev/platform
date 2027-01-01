import { DateTime, Effect, Option, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/janitor.ts";
import type { Note } from "#modules/chalk/model.ts";
import { isFine } from "#modules/chalk/server/isFine.ts";
import { LineRows, NoteRows } from "#modules/chalk/server/repositories.ts";

const NoteId = Schema.Struct({ id: Schema.Int });
export const Check = defineQueue({ name: "check", schema: NoteId });
// Words go at once. A line goes up to the piece that the job is for.
export const Sweep = defineQueue({ name: "sweep", schema: Schema.Struct({ ...NoteId.fields, pieces: Schema.optional(Schema.Int) }) });

const decide = Effect.fn("Chalk.decide")(function* ({ id, text, userId }: Note) {
	const rows = yield* NoteRows;
	if (isFine(text ?? "")) {
		yield* rows.update({ id, liveAt: yield* DateTime.now, stage: "live", userId }, { columns: ["liveAt", "stage"] });
		yield* Sweep.enqueue({ id }, { startAfter: JANITOR_COMES_AFTER_SECONDS });
	} else {
		yield* rows.update({ endedAt: yield* DateTime.now, id, stage: "refused", userId }, { columns: ["endedAt", "stage"] });
	}
}, transact());

export const check = Check.handle(
	Effect.fn("Chalk.check")(function* ({ id }) {
		const rows = yield* NoteRows;
		const note = yield* rows.findOne({ where: { id, stage: { in: ["waiting", "checking"] }, userId: anyone } });
		if (Option.isSome(note)) {
			yield* rows.update({ checkedAt: yield* DateTime.now, id, stage: "checking", userId: note.value.userId }, { columns: ["checkedAt", "stage"] });
			yield* decide(note.value);
		}
	}),
);

const takes = Effect.fn("Chalk.takes")(function* (noteId: number, pieces: number) {
	const lines = yield* LineRows;
	const line = yield* lines.findOne({ where: { noteId } });
	if (Option.isNone(line)) {
		return true;
	}
	const swept = Math.max(pieces, line.value.swept);
	yield* lines.update({ noteId, swept, updatedAt: yield* DateTime.now }, { columns: ["swept", "updatedAt"] });
	return swept >= line.value.strokes.length;
});

export const sweep = Sweep.handle(
	Effect.fn("Chalk.sweep")(function* ({ id, pieces }) {
		const rows = yield* NoteRows;
		const note = yield* rows.findOne({ where: { id, stage: { in: ["drawing", "live"] }, userId: anyone } });
		if (Option.isSome(note) && (pieces === undefined || (yield* takes(id, pieces)))) {
			yield* rows.update({ endedAt: yield* DateTime.now, id, stage: "swept", userId: note.value.userId }, { columns: ["endedAt", "stage"] });
		}
	}, transact()),
);
