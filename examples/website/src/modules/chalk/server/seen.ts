import { Effect } from "effect";
import type { Note } from "#modules/chalk/model.ts";
import { Creatures } from "#modules/chalk/server/repositories.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

// What strangers may see of these notes: who made them as a creature, never as an account, and no words before the check has read them.
export const seen = Effect.fn("Chalk.seen")(function* (rows: readonly Note[]) {
	const ids = [...new Set(rows.flatMap(({ creatureId, wiperId }) => (wiperId === null ? [creatureId] : [creatureId, wiperId])))];
	const makers = yield* (yield* Creatures).findMany({ where: { id: { in: ids } } });
	const faces = new Map(makers.map(({ colour, hat, id, name }) => [id, { colour, hat, id, name }]));
	return rows.flatMap(({ createdAt, creatureId, endedAt, id, part, stage, strokes, text, wiperId, x, y }): (typeof Chalk.Type)[] => {
		const by = faces.get(creatureId);
		if (by === undefined) {
			return [];
		}
		const isRead = stage === "live" || stage === "wiped" || stage === "swept";
		const wiper = wiperId === null ? null : (faces.get(wiperId) ?? null);
		return [{ by, createdAt, endedAt, id, part, stage, strokes: isRead ? strokes : null, text: isRead ? text : null, wiper, x, y }];
	});
});
