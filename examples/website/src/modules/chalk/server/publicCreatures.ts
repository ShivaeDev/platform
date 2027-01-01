import { Effect } from "effect";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { CreatureRepository } from "#modules/chalk/server/repositories.ts";

// The creatures with these ids, by id. A creature is the little avatar of a visitor. Everybody may see it, but not which account it belongs to.
export const publicCreatures = Effect.fn("Chalk.publicCreatures")(function* (creatureIds: readonly number[]) {
	const rows = yield* (yield* CreatureRepository).findMany({ where: { id: { in: [...new Set(creatureIds)] }, userId: anyone } });
	return new Map(rows.map(({ userId: _userId, ...publicCreature }) => [publicCreature.id, publicCreature]));
});
