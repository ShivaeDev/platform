import { Effect } from "effect";
import type { Note } from "#modules/chalk/model.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { NoteRows } from "#modules/chalk/server/repositories.ts";
import type { Spot } from "#modules/chalk/shapes.ts";

type Marks = Pick<typeof Note.insert.Type, "createdAt" | "liveAt" | "stage" | "strokes" | "text">;

export const putUp = Effect.fn("Chalk.putUp")(function* (spot: typeof Spot.Type, marks: Marks) {
	const { id: creatureId, userId } = yield* ownCreature;
	const untouched = { checkedAt: null, endedAt: null, rubs: [], wipedAt: null, wiperId: null };
	return yield* (yield* NoteRows).insert({ ...untouched, ...spot, ...marks, creatureId, userId });
});
