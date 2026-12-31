import { Effect } from "effect";
import type { RubRow } from "#modules/chalk/model.ts";
import { faces } from "#modules/chalk/server/faces.ts";
import type { Rubbed } from "#modules/chalk/shapes.ts";

export const rubbed = Effect.fn("Chalk.rubbed")(function* (rows: readonly RubRow[]) {
	const wipers = yield* faces(rows.map(({ creatureId }) => creatureId));
	return rows.flatMap(({ block: _block, creatureId, id: _id, ...rub }): (typeof Rubbed.Type)[] => {
		const by = wipers.get(creatureId);
		return by === undefined ? [] : [{ ...rub, by }];
	});
});
