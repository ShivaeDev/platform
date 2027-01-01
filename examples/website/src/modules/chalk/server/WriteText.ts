import { DateTime, Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { insertNote } from "#modules/chalk/server/insertNote.ts";
import { CheckTextQueue } from "#modules/chalk/server/jobs.ts";
import { spendSlice } from "#modules/chalk/server/spendSlice.ts";
import { NewText } from "#modules/chalk/shapes.ts";

const MEDIUM_STRENGTH = 2;

// The note and the job that checks its text are saved together, or neither is.
const saveText = Effect.fn("Chalk.saveText")(function* ({ text, ...placement }: typeof NewText.Type, createdAt: DateTime.Utc) {
	const { id } = yield* insertNote({
		...placement,
		createdAt,
		liveAt: null,
		pieces: null,
		stage: "waiting",
		strength: MEDIUM_STRENGTH,
		text,
		tool: "chalk",
	});
	yield* CheckTextQueue.enqueue({ id });
	return { id, text };
}, transact());

// A visitor writes a text in chalk on the page. Others can read it once the job has checked it for links and rude words.
export const WriteText = command("writeText", {
	payload: NewText,
	*run(newText) {
		const createdAt = yield* DateTime.now;
		const { slicesLeft } = yield* spendSlice;
		const { id, text } = yield* saveText(newText, createdAt);
		return { id, slicesLeft, text };
	},
});
