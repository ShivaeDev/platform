import { Effect, Option } from "effect";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { Creatures } from "#modules/chalk/server/repositories.ts";

export const ownCreature = Effect.gen(function* () {
	const { id: userId } = yield* SessionUser;
	return yield* Option.match(yield* (yield* Creatures).findOne({ where: { userId } }), {
		onNone: () => Effect.fail(new NotFound({ message: "Your creature has flown away. Reload the page for a new one." })),
		onSome: Effect.succeed,
	});
});
