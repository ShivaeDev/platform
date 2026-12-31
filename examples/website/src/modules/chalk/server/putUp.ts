import { DateTime, Effect } from "effect";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { rateLimit } from "@shivaedev/rate-limit/rateLimit.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import type { Note } from "#modules/chalk/model.ts";
import { Check } from "#modules/chalk/server/jobs.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";
import type { Spot, Strokes } from "#modules/chalk/shapes.ts";

type Marks = { readonly strokes: typeof Strokes.Type; readonly text: null } | { readonly strokes: null; readonly text: string };

// The note and the job that checks it are saved together, or neither is.
const save = Effect.fn("Chalk.save")(function* (note: Omit<typeof Note.insert.Type, "createdAt" | "endedAt" | "stage" | "wiperId">) {
	const { id } = yield* (yield* NoteRows).insert({ ...note, createdAt: yield* DateTime.now, endedAt: null, stage: "waiting", wiperId: null });
	yield* Check.enqueue({ id });
	return { id };
}, transact());

export const putUp = Effect.fn("Chalk.putUp")(function* ({ part, x, y }: typeof Spot.Type, marks: Marks) {
	const { id: userId } = yield* SessionUser;
	yield* rateLimit({ key: `chalk:${userId}`, per: 12, window: "1 minute" });
	const { id: creatureId } = yield* ownCreature;
	return yield* save({ creatureId, part, userId, x, y, ...marks });
});
