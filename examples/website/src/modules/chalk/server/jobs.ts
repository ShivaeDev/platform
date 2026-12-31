import { DateTime, Effect, Option, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { isFine } from "#modules/chalk/server/isFine.ts";
import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/server/janitor.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";

const NoteId = Schema.Struct({ id: Schema.Int });
export const Check = defineQueue({ name: "check", schema: NoteId });
export const Sweep = defineQueue({ name: "sweep", schema: NoteId });

const decide = Effect.fn("Chalk.decide")(function* (id: number, text: string | null) {
	const rows = yield* NoteRows;
	if (isFine(text ?? "")) {
		yield* rows.update({ id, liveAt: yield* DateTime.now, stage: "live" }, { columns: ["liveAt", "stage"] });
		yield* Sweep.enqueue({ id }, { startAfter: JANITOR_COMES_AFTER_SECONDS });
	} else {
		yield* rows.update({ endedAt: yield* DateTime.now, id, stage: "refused" }, { columns: ["endedAt", "stage"] });
	}
}, transact());

export const check = Check.handle(
	Effect.fn("Chalk.check")(function* ({ id }) {
		const rows = yield* NoteRows;
		const note = yield* rows.findOne({ where: { id, stage: { in: ["waiting", "checking"] } } });
		if (Option.isSome(note)) {
			yield* rows.update({ checkedAt: yield* DateTime.now, id, stage: "checking" }, { columns: ["checkedAt", "stage"] });
			yield* decide(id, note.value.text);
		}
	}),
);

export const sweep = Sweep.handle(
	Effect.fn("Chalk.sweep")(function* ({ id }) {
		const rows = yield* NoteRows;
		if (Option.isSome(yield* rows.findOne({ where: { id, stage: { in: ["drawing", "live"] } } }))) {
			yield* rows.update({ endedAt: yield* DateTime.now, id, stage: "swept" }, { columns: ["endedAt", "stage"] });
		}
	}),
);
