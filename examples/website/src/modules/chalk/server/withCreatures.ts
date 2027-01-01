import { Effect } from "effect";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { CreatureRepository } from "#modules/chalk/server/repositories.ts";

// Replaces the `creatureId` of each row by the creature itself, the little avatar of the visitor who made the row. Everybody may see a creature, but
// not which account it belongs to. A row whose creature was deleted in the meantime is left out.
export const withCreatures = Effect.fn("Chalk.withCreatures")(function* <Row extends { readonly creatureId: number }>(rows: readonly Row[]) {
	const creatureIds = [...new Set(rows.map(({ creatureId }) => creatureId))];
	const creatures = yield* (yield* CreatureRepository).findMany({ where: { id: { in: creatureIds }, userId: anyone } });
	const creaturesById = new Map(creatures.map(({ userId: _userId, ...publicCreature }) => [publicCreature.id, publicCreature]));
	return rows.flatMap(({ creatureId, ...row }) => {
		const creature = creaturesById.get(creatureId);
		return creature === undefined ? [] : [{ ...row, creature }];
	});
});
