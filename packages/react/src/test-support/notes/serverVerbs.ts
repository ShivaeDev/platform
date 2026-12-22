import { Effect } from "effect";
import { catchUp, settleScreens } from "#test/notes/catchUp.ts";
import type { Person } from "#test/notes/people.ts";
import { type AccountCall, type HoldPoint, type HostCall, isAccountCall, type StoreFaults } from "#test/notes/storeFaults.ts";
import type { World } from "#test/notes/story.ts";

export function serverVerbs(world: World) {
	const { faults, people } = world.host;
	return {
		answersAgain: () => faults.recovers,
		doubtsTheSessionsOf: (person: Person) => Effect.sync(() => people.doubts(person)),
		endsTheSessionsOf: (person: Person) => Effect.sync(() => people.endsSessions(person)),
		errorsHeard: () => world.host.browserErrors,
		fails: (...[call, failure]: Parameters<StoreFaults["fails"]>) => faults.fails(call, failure),
		holdsNext: (call: HostCall, at?: HoldPoint) => faults.holdsNext(call, at ?? "before it runs"),
		letsGo: (call: HostCall) =>
			Effect.sync(() => world.tell(`the server lets the held ${call} go`)).pipe(
				Effect.andThen(faults.letsGo(call)),
				Effect.andThen(isAccountCall(call) ? settleScreens(world) : catchUp(world)),
			),
		makesAdmin: (person: Person, admin: boolean) => Effect.sync(() => people.makesAdmin(person, admin)),
		stopsAnswering: (call: HostCall) => faults.breaks(call),
		timesAsked: (call: AccountCall) => Effect.sync(() => people.timesAsked(call)),
		trustsTheSessionsAgain: () => Effect.sync(() => people.doubts(undefined)),
	};
}
