import { Effect, Option } from "effect";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { CreatureRepository } from "#modules/chalk/server/repositories.ts";

// The creature is the avatar of the signed-in visitor. Everybody gets exactly one together with their guest account, and it signs what they draw.
export const findOwnCreature = Effect.gen(function* () {
	const { id: userId } = yield* SessionUser;
	const creatures = yield* CreatureRepository;
	const creature = yield* creatures.findOne({ where: { userId } });
	if (Option.isNone(creature)) {
		return yield* new NotFound({ message: "Your creature has flown away. Reload the page for a new one." });
	}
	return creature.value;
});
