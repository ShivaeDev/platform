import { Effect, Random } from "effect";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { Creatures } from "#modules/chalk/server/repositories.ts";
import { COATS, COLOURS, FACES, HATS, MANNERS, WINGS } from "#modules/chalk/shapes.ts";

const NAMES = ["Pip", "Moss", "Dot", "Fig", "Bean", "Juno", "Wisp", "Tock"];

// A new guest has a creature before the page lets them in.
export const hatch = Effect.gen(function* () {
	const { id: userId } = yield* SessionUser;
	yield* (yield* Creatures).insert({
		coat: yield* Random.choice(COATS),
		colour: yield* Random.choice(COLOURS),
		face: yield* Random.choice(FACES),
		hat: yield* Random.choice(HATS),
		manner: yield* Random.choice(MANNERS),
		name: yield* Random.choice(NAMES),
		userId,
		wings: yield* Random.choice(WINGS),
	});
}).pipe(Effect.provide(Creatures.layer), Effect.orDie);
