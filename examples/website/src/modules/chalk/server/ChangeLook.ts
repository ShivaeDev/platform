import { Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { findOwnCreature } from "#modules/chalk/server/findOwnCreature.ts";
import { isAllowedText } from "#modules/chalk/server/isAllowedText.ts";
import { CreatureRepository } from "#modules/chalk/server/repositories.ts";
import { lookAttributes } from "#modules/chalk/server/visitorSpanAttributes.ts";
import { CreatureLook } from "#modules/chalk/shapes.ts";

// A visitor changes the clothes, colours and name of their creature, the little avatar that flies over the page. Everybody can read the name.
export const ChangeLook = command("changeLook", {
	payload: CreatureLook,
	*run(look) {
		yield* Effect.annotateCurrentSpan(lookAttributes(look));
		if (!isAllowedText(look.name)) {
			return yield* new BadRequest({ field: "name", message: "Choose another name" });
		}
		const creatures = yield* CreatureRepository;
		const creature = yield* findOwnCreature;
		yield* creatures.update({ ...creature, ...look });
	},
});
