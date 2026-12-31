import { command } from "@shivaedev/contract/operation.ts";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { isFine } from "#modules/chalk/server/isFine.ts";
import { ownCreature } from "#modules/chalk/server/ownCreature.ts";
import { Creatures } from "#modules/chalk/server/repositories.ts";
import { Look } from "#modules/chalk/shapes.ts";

export const Dress = command("dress", {
	payload: Look,
	*run(look) {
		if (!isFine(look.name)) {
			return yield* new BadRequest({ field: "name", message: "Choose another name" });
		}
		const creature = yield* ownCreature;
		yield* (yield* Creatures).update({ ...creature, ...look });
	},
});
