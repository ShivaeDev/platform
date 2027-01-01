import { Effect, Option } from "effect";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { OptionalIdentity } from "@shivaedev/identity/identity.ts";
import { CreatureRepository } from "#modules/chalk/server/repositories.ts";
import { waitInCrowd } from "#modules/chalk/server/waitInCrowd.ts";

const MAX_CREATURES_SHOWN = 40;
const MAX_PEOPLE_AT_BOARD = 120;

// Who has the page open right now. Somebody with several browser windows is listed once, by their creature.
// Visitors without an account have no creature, so they are only counted, as "watching".
// The server has the memory to keep the chalkboard up to date for a limited number of people. They are listed in the order in which they came, and
// for whoever comes after the last place, `isBoardFull` is true until somebody leaves: they see the page without chalk.
export const PeopleOnline = query("peopleOnline", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		yield* waitInCrowd;
		const openPages = yield* (yield* LiveServer).whoIsHere();
		const userIds = [...new Set(openPages.flatMap(({ personId }) => personId ?? []))];
		const viewer = yield* OptionalIdentity;
		const isBoardFull = Option.isSome(viewer) && userIds.indexOf(viewer.value.id) >= MAX_PEOPLE_AT_BOARD;
		const rows = yield* (yield* CreatureRepository).findMany({ where: { userId: { in: userIds.slice(0, MAX_CREATURES_SHOWN) } } });
		const creatures = rows.map(({ userId: _userId, ...publicCreature }) => publicCreature);
		return { creatures, isBoardFull, watchingCount: openPages.filter(({ personId }) => personId === undefined).length };
	},
});
