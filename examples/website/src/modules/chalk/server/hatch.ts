import { Effect, Random } from "effect";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { Creatures } from "#modules/chalk/server/repositories.ts";
import { COLOURS, HATS } from "#modules/chalk/shapes.ts";

const NAMES = ["Pip", "Moss", "Dot", "Fig", "Bean", "Juno", "Wisp", "Tock"];

// A new guest has a creature before the page lets them in.
export const hatch = Effect.gen(function* () {
	const { id: userId } = yield* SessionUser;
	yield* (yield* Creatures).insert({
		colour: yield* Random.choice(COLOURS),
		hat: yield* Random.choice(HATS),
		name: yield* Random.choice(NAMES),
		userId,
	});
}).pipe(Effect.provide(Creatures.layer), Effect.orDie);
