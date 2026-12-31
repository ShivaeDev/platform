import { DateTime } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { Petals } from "#modules/chalk/Flower.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { FlowerRows } from "#modules/chalk/server/repositories.ts";
import { takesToken } from "#modules/chalk/server/takesToken.ts";

export const Plant = command("plant", {
	payload: { petals: Petals },
	*run({ petals }) {
		const { userId, ...by } = yield* ownCreature;
		const taken = yield* takesToken;
		const plantedAt = yield* DateTime.now;
		yield* (yield* FlowerRows).upsert({ creatureId: by.id, petals, plantedAt, userId }, { updateColumns: ["petals", "plantedAt"] });
		return { ...taken, by };
	},
});
