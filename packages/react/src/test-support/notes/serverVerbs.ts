import { Effect } from "effect";
import { catchUp } from "#test/notes/catchUp.ts";
import type { StoreCall } from "#test/notes/Store.ts";
import type { HoldPoint, StoreFaults } from "#test/notes/storeFaults.ts";
import type { World } from "#test/notes/story.ts";

export function serverVerbs(world: World) {
	const { faults } = world.host;
	return {
		answersAgain: () => faults.recovers,
		errorsHeard: () => world.host.browserErrors,
		fails: (...[call, failure]: Parameters<StoreFaults["fails"]>) => faults.fails(call, failure),
		holdsNext: (call: StoreCall, at?: HoldPoint) => faults.holdsNext(call, at ?? "before it runs"),
		letsGo: (call: StoreCall) =>
			Effect.sync(() => world.tell(`the server lets the held ${call} go`)).pipe(Effect.andThen(faults.letsGo(call)), Effect.andThen(catchUp(world))),
		stopsAnswering: (call: StoreCall) => faults.breaks(call),
	};
}
