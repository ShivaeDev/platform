import { DateTime, Effect, Option } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { begunAt } from "#modules/chalk/server/begunAt.ts";
import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/server/janitor.ts";
import { Sweep } from "#modules/chalk/server/jobs.ts";
import { putUp } from "#modules/chalk/server/putUp.ts";
import { LineRows, NoteRows } from "#modules/chalk/server/repositories.ts";
import { takesToken } from "#modules/chalk/server/takesToken.ts";
import { type Drawn, DrawnLines, MOST_PIECES } from "#modules/chalk/shapes.ts";

const begin = Effect.fn("Chalk.begin")(function* ({ beganAt, done, id: _id, piece, ...spot }: typeof Drawn.Type, now: DateTime.Utc) {
	const strokes = [piece];
	const { id } = yield* putUp(spot, {
		createdAt: begunAt(beganAt, now),
		liveAt: done ? now : null,
		stage: done ? "live" : "drawing",
		strokes: done ? strokes : null,
		text: null,
	});
	yield* (yield* LineRows).insert({ done, noteId: id, strokes, updatedAt: now });
	yield* Sweep.enqueue({ id }, { startAfter: JANITOR_COMES_AFTER_SECONDS });
	return { id };
});

const goOn = Effect.fn("Chalk.goOn")(function* (id: number, { done, piece }: Pick<typeof Drawn.Type, "done" | "piece">, now: DateTime.Utc) {
	const { id: userId } = yield* SessionUser;
	const [notes, lines] = [yield* NoteRows, yield* LineRows];
	const note = yield* notes.findOne({ where: { id, stage: "drawing", userId } });
	const line = yield* lines.findOne({ where: { noteId: id } });
	if (Option.isNone(note) || Option.isNone(line)) {
		return yield* new NotFound({ message: "This line is gone. Start a new one." });
	}
	const strokes = piece.length === 0 ? line.value.strokes : [...line.value.strokes, piece].slice(0, MOST_PIECES);
	yield* lines.update({ done, noteId: id, strokes, updatedAt: now });
	if (done) {
		yield* notes.update({ id, liveAt: now, stage: "live", strokes, userId }, { columns: ["liveAt", "stage", "strokes"] });
	}
	return { id };
});

const saveLines = Effect.fn("Chalk.saveLines")(function* (lines: readonly (typeof Drawn.Type)[], now: DateTime.Utc) {
	return yield* Effect.forEach(lines, (line) => (line.id === null ? begin(line, now) : goOn(line.id, line, now)));
}, transact());

// A line goes up while it is drawn: the first piece makes the note, each further one is added at its end, and lifting the chalk finishes it.
export const Draw = command("draw", {
	payload: DrawnLines,
	*run({ lines }) {
		const now = yield* DateTime.now;
		const { left } = yield* takesToken;
		const saved = yield* saveLines(lines, now);
		return { ids: saved.map(({ id }) => id), left };
	},
});
