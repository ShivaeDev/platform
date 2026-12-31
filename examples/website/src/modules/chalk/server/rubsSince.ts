import type { DateTime } from "effect";
import { Effect } from "effect";
import { faces } from "#modules/chalk/server/faces.ts";
import { RubRows } from "#modules/chalk/server/repositories.ts";
import type { Rubbed } from "#modules/chalk/shapes.ts";

const MOST_RUBS = 2000;

export const rubsSince = Effect.fn("Chalk.rubsSince")(function* (since: DateTime.Utc) {
	const rows = yield* (yield* RubRows).findMany({
		limit: MOST_RUBS,
		orderBy: { direction: "desc", field: "id" },
		where: { rubbedAt: { gte: since } },
	});
	const wipers = yield* faces(rows.map(({ creatureId }) => creatureId));
	return rows.flatMap(({ creatureId, id: _id, ...rub }): (typeof Rubbed.Type)[] => {
		const by = wipers.get(creatureId);
		return by === undefined ? [] : [{ ...rub, by }];
	});
});
