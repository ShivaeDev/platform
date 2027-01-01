import { Effect, Option } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { OptionalIdentity } from "@shivaedev/identity/identity.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { FlowerRepository } from "#modules/chalk/server/repositories.ts";
import { withCreatures } from "#modules/chalk/server/withCreatures.ts";

// The page shows two flowers of other visitors beside the visitor's own, which may itself be among the newest.
const NEWEST_FLOWER_COUNT = 3;
const PUBLIC_COLUMNS = ["creatureId", "petals"] as const;

// The flowers that visitors drew last and the visitor's own one, each with the creature of whoever drew it.
export const NewestFlowers = query("newestFlowers", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const flowers = yield* FlowerRepository;
		const viewer = yield* OptionalIdentity;
		const ownFlowers = Option.isSome(viewer) ? yield* flowers.findMany({ select: PUBLIC_COLUMNS, where: { userId: viewer.value.id } }) : [];
		const newestFlowers = yield* flowers.findMany({
			limit: NEWEST_FLOWER_COUNT,
			orderBy: { direction: "desc", field: "plantedAt" },
			select: PUBLIC_COLUMNS,
			where: { userId: anyone },
		});
		const [ownFlower = null] = yield* withCreatures(ownFlowers);
		return { newest: yield* withCreatures(newestFlowers), ownFlower };
	},
});
