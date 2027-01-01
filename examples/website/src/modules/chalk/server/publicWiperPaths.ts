import { Effect } from "effect";
import type { WiperPathRow } from "#modules/chalk/model.ts";
import { publicCreatures } from "#modules/chalk/server/publicCreatures.ts";
import type { SavedWiperPath } from "#modules/chalk/shapes.ts";

// These wiper paths as everybody may see them: each with the creature of the visitor who wiped, whom the page shows at work.
export const publicWiperPaths = Effect.fn("Chalk.publicWiperPaths")(function* (rows: readonly WiperPathRow[]) {
	const creatures = yield* publicCreatures(rows.map(({ creatureId }) => creatureId));
	return rows.flatMap(({ block: _block, creatureId, id: _id, ...wiperPath }): (typeof SavedWiperPath.Type)[] => {
		const creature = creatures.get(creatureId);
		return creature === undefined ? [] : [{ ...wiperPath, creature }];
	});
});
