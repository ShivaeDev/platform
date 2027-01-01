import { Effect } from "effect";
import type { WiperPathRow } from "#modules/chalk/model.ts";
import { withCreatures } from "#modules/chalk/server/withCreatures.ts";
import type { SavedWiperPath } from "#modules/chalk/shapes.ts";

// These wiper paths as everybody may see them: each with the creature of the visitor who wiped, whom the page shows at work.
export const toPublicWiperPaths = Effect.fn("Chalk.toPublicWiperPaths")(function* (rows: readonly WiperPathRow[]) {
	return (yield* withCreatures(rows)).map(({ block: _block, id: _id, ...wiperPath }): typeof SavedWiperPath.Type => wiperPath);
});
