import { DateTime } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { Petals } from "#modules/chalk/Flower.ts";
import { countAgainstRateLimit } from "#modules/chalk/server/countAgainstRateLimit.ts";
import { findOwnCreature } from "#modules/chalk/server/findOwnCreature.ts";
import { FlowerRepository } from "#modules/chalk/server/repositories.ts";

// Saves the flower whose petals a visitor has drawn. Each visitor has one flower, so planting again replaces its petals.
export const PlantFlower = command("plantFlower", {
	payload: { petals: Petals },
	*run({ petals }) {
		const flowers = yield* FlowerRepository;
		const { userId, ...publicCreature } = yield* findOwnCreature;
		const { savesLeft } = yield* countAgainstRateLimit;
		const plantedAt = yield* DateTime.now;
		yield* flowers.upsert({ creatureId: publicCreature.id, petals, plantedAt, userId }, { updateColumns: ["petals", "plantedAt"] });
		return { creature: publicCreature, savesLeft };
	},
});
