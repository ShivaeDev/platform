import { Effect, Option } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { OptionalIdentity } from "@shivaedev/identity/identity.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import type { FlowerRow } from "#modules/chalk/model.ts";
import { publicCreatures } from "#modules/chalk/server/publicCreatures.ts";
import { FlowerRepository } from "#modules/chalk/server/repositories.ts";

// The page shows two flowers of other visitors beside the visitor's own, which may itself be among the newest.
const NEWEST_FLOWER_COUNT = 3;

// The flowers that visitors drew last and the visitor's own one, each with the creature of whoever drew it.
export const NewestFlowers = query("newestFlowers", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const flowers = yield* FlowerRepository;
		const ownFlower = yield* Option.match(yield* OptionalIdentity, {
			onNone: () => Effect.succeedNone,
			onSome: ({ id: userId }) => flowers.findOne({ where: { userId } }),
		});
		const ownFlowers = Option.toArray(ownFlower);
		const newestFlowers = yield* flowers.findMany({
			limit: NEWEST_FLOWER_COUNT,
			orderBy: { direction: "desc", field: "plantedAt" },
			where: { userId: anyone },
		});
		const creatures = yield* publicCreatures([...newestFlowers, ...ownFlowers].map(({ creatureId }) => creatureId));
		function withCreatures(rows: readonly FlowerRow[]) {
			return rows.flatMap(({ creatureId, petals }) => {
				const creature = creatures.get(creatureId);
				return creature === undefined ? [] : [{ creature, petals }];
			});
		}
		return { newest: withCreatures(newestFlowers), ownFlower: withCreatures(ownFlowers)[0] ?? null };
	},
});
