import { Effect } from "effect";
import { Creatures } from "#modules/chalk/server/repositories.ts";

// What strangers may see of somebody: the creature, never the account.
export const faces = Effect.fn("Chalk.faces")(function* (ids: readonly number[]) {
	const found = yield* (yield* Creatures).findMany({ where: { id: { in: [...new Set(ids)] } } });
	return new Map(found.map(({ colour, hat, id, name }) => [id, { colour, hat, id, name }]));
});
