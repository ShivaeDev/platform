import { Effect } from "effect";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { Creatures } from "#modules/chalk/server/repositories.ts";

// Everybody once, in however many windows. Who has no chalk yet only counts.
export const Here = query("here", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		const pages = yield* (yield* LiveServer).whoIsHere();
		const people = [...new Set(pages.flatMap(({ personId }) => personId ?? []))].slice(0, 40);
		const found = yield* (yield* Creatures).findMany({ where: { userId: { in: people } } });
		const creatures = found.map(({ userId: _userId, ...face }) => face);
		return { creatures, watching: pages.filter(({ personId }) => personId === undefined).length };
	},
});
