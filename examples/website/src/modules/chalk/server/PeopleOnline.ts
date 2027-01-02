import { Effect } from "effect";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { CreatureRepository } from "#modules/chalk/server/repositories.ts";
import { waitInCrowd } from "#modules/chalk/server/waitInCrowd.ts";

const MAX_CREATURES_SHOWN = 40;

// Who has the page open right now. Somebody with several browser windows is listed once, by their creature.
// Visitors without an account have no creature, so they are only counted, as "watching".
export const PeopleOnline = query("peopleOnline", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		yield* waitInCrowd;
		const openPages = yield* (yield* LiveServer).whoIsHere();
		const userIds = [...new Set(openPages.flatMap(({ personId }) => personId ?? []))];
		const rows = yield* (yield* CreatureRepository).findMany({ where: { userId: { in: userIds.slice(0, MAX_CREATURES_SHOWN) } } });
		const creatures = rows.map(({ userId: _userId, ...publicCreature }) => publicCreature);
		return { creatures, watchingCount: openPages.filter(({ personId }) => personId === undefined).length };
	},
});
