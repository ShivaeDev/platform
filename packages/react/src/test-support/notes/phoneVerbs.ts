import { Effect } from "effect";
import { catchUp } from "#test/notes/catchUp.ts";
import { openPhone } from "#test/notes/openPhone.ts";
import type { Person } from "#test/notes/people.ts";
import type { World } from "#test/notes/story.ts";

export function phoneVerbs(world: World, person: Person) {
	const phone = Effect.runSync(Effect.cached(openPhone(world.host, person)));
	return {
		saves: Effect.fnUntraced(function* (...[id, change]: Parameters<Effect.Success<typeof phone>["saves"]>) {
			world.tell(`${person}'s phone saves note ${id} with ${JSON.stringify(change)}`);
			yield* (yield* phone).saves(id, change);
			yield* catchUp(world);
		}),
	};
}
