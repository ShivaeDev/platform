import { Effect } from "effect";
import { catchUp } from "#test/notes/catchUp.ts";
import { openPhone } from "#test/notes/openPhone.ts";
import type { Person } from "#test/notes/people.ts";
import type { World } from "#test/notes/story.ts";

export function phoneVerbs(world: World, person: Person) {
	const phone = Effect.runSync(Effect.cached(openPhone(world.host, person)));
	return {
		adds: Effect.fnUntraced(function* (title: string) {
			world.tell(`${person}'s phone adds ${title}`);
			yield* (yield* phone).adds(title);
			yield* catchUp(world);
		}),
		deletes: Effect.fnUntraced(function* (id: number) {
			world.tell(`${person}'s phone deletes note ${id}`);
			yield* (yield* phone).deletes(id);
			yield* catchUp(world);
		}),
		pins: Effect.fnUntraced(function* (id: number) {
			world.tell(`${person}'s phone pins note ${id}`);
			yield* (yield* phone).pins(id);
			yield* catchUp(world);
		}),
		saves: Effect.fnUntraced(function* (...[id, change]: Parameters<Effect.Success<typeof phone>["saves"]>) {
			world.tell(`${person}'s phone saves note ${id} with ${JSON.stringify(change)}`);
			yield* (yield* phone).saves(id, change);
			yield* catchUp(world);
		}),
	};
}
