import { Effect, Random } from "effect";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { CreatureRepository } from "#modules/chalk/server/repositories.ts";
import { COATS, COLOURS, FACES, HATS, TEMPERAMENTS, WINGS } from "#modules/chalk/shapes.ts";

const CREATURE_NAMES = ["Pip", "Moss", "Dot", "Fig", "Bean", "Juno", "Wisp", "Tock"];

// Gives a new visitor a random creature, the little avatar that flies over the page for them. It runs once, when their guest account is created.
export const createCreature = Effect.gen(function* () {
	const { id: userId } = yield* SessionUser;
	const creatures = yield* CreatureRepository;
	yield* creatures.insert({
		coat: yield* Random.choice(COATS),
		colour: yield* Random.choice(COLOURS),
		face: yield* Random.choice(FACES),
		hat: yield* Random.choice(HATS),
		name: yield* Random.choice(CREATURE_NAMES),
		temperament: yield* Random.choice(TEMPERAMENTS),
		userId,
		wings: yield* Random.choice(WINGS),
	});
}).pipe(Effect.provide(CreatureRepository.layer), Effect.orDie);
