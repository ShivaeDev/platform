import { Effect } from "effect";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { Creatures } from "#modules/chalk/server/repositories.ts";

// What strangers may see of somebody: the creature, never the account.
export const faces = Effect.fn("Chalk.faces")(function* (ids: readonly number[]) {
	const found = yield* (yield* Creatures).findMany({ where: { id: { in: [...new Set(ids)] }, userId: anyone } });
	return new Map(found.map(({ userId: _userId, ...face }) => [face.id, face]));
});
