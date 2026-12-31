import { Effect } from "effect";
import type { Note } from "#modules/chalk/model.ts";
import { faces } from "#modules/chalk/server/faces.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

// What strangers may see of these notes: no words before the check has read them.
export const seen = Effect.fn("Chalk.seen")(function* (rows: readonly Note[]) {
	const makers = yield* faces(rows.map(({ creatureId }) => creatureId));
	return rows.flatMap(({ block: _block, creatureId, strokes, text, userId: _userId, ...note }): (typeof Chalk.Type)[] => {
		const by = makers.get(creatureId);
		const isRead = note.stage === "live" || note.stage === "swept" || note.stage === "wiped";
		return by === undefined ? [] : [{ ...note, by, strokes: isRead ? strokes : null, text: isRead ? text : null }];
	});
});
