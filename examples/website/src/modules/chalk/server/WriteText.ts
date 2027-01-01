import { DateTime, Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { countAgainstRateLimit } from "#modules/chalk/server/countAgainstRateLimit.ts";
import { insertNote } from "#modules/chalk/server/insertNote.ts";
import { CheckTextQueue } from "#modules/chalk/server/jobs.ts";
import { textAttributes } from "#modules/chalk/server/visitorSpanAttributes.ts";
import { NewText } from "#modules/chalk/shapes.ts";

const MEDIUM_STRENGTH = 2;

// A visitor writes a text in chalk on the page. Others can read it once the job has checked it for links and rude words.
export const WriteText = command("writeText", {
	payload: NewText,
	*run({ text, ...placement }) {
		yield* Effect.annotateCurrentSpan(textAttributes(placement));
		const createdAt = yield* DateTime.now;
		const { savesLeft } = yield* countAgainstRateLimit;
		const note = { ...placement, createdAt, liveAt: null, pieces: null, stage: "waiting", strength: MEDIUM_STRENGTH, text, tool: "chalk" } as const;
		// The note and the job that checks its text are saved together, or neither is.
		const { id } = yield* insertNote(note).pipe(
			Effect.tap((savedNote) => CheckTextQueue.enqueue({ id: savedNote.id })),
			transact(),
		);
		return { id, savesLeft, text };
	},
});
