import { Effect, SubscriptionRef } from "effect";
import { openPhone } from "#test/notes/openPhone.ts";
import type { Person } from "#test/notes/people.ts";
import type { World } from "#test/notes/story.ts";

export function phoneVerbs(world: World, person: Person) {
	const phone = Effect.runSync(Effect.cached(openPhone(world.host, person)));
	return {
		saves: Effect.fnUntraced(function* (...[id, change]: Parameters<Effect.Success<typeof phone>["saves"]>) {
			world.tell(`${person}'s phone saves note ${id} with ${JSON.stringify(change)}`);
			yield* (yield* phone).saves(id, change);
			const held = yield* SubscriptionRef.get(world.host.faults.held);
			// A screen whose own read the server holds cannot show the change yet.
			const catchesUp = !(held.has("read") || held.has("list"));
			yield* Effect.forEach(world.browsers.get(person)?.tabs ?? [], ({ driver }) => (catchesUp ? driver.sync() : driver.settle()));
		}),
	};
}
