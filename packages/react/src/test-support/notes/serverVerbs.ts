import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { catchUp, settleScreens } from "#test/notes/catchUp.ts";
import type { Forgettable } from "#test/notes/openHost.ts";
import type { Person } from "#test/notes/people.ts";
import { type HoldPoint, type HostCall, isAccountCall, type StoreFaults } from "#test/notes/storeFaults.ts";
import type { World } from "#test/notes/story.ts";

export function serverVerbs(world: World) {
	const { faults, people } = world.host;
	return {
		answersAgain: () => faults.recovers,
		deploys: Effect.fnUntraced(function* (build: string, forgets?: readonly Forgettable[]) {
			world.tell(`the ${build} build of the app is deployed${forgets === undefined ? "" : `, which no longer answers ${forgets.join(" and ")}`}`);
			const pages = [...world.browsers.values()];
			yield* world.host.deploys(
				build,
				Effect.forEach(pages, (page) => page.becomes("reconnecting"), { discard: true }),
				forgets,
			);
			yield* Effect.forEach(pages, (page) => page.becomes("live"), { discard: true });
			// A page asks the new host for its version up to five seconds after the connection is back.
			yield* TestClock.adjust("5 seconds");
			yield* catchUp(world);
		}),
		doubtsTheSessionsOf: (person: Person) => Effect.sync(() => people.doubts(person)),
		endsTheSessionsOf: (person: Person) => Effect.sync(() => people.endsSessions(person)),
		errorsHeard: () => world.host.browserErrors,
		fails: (...[call, failure]: Parameters<StoreFaults["fails"]>) => faults.fails(call, failure),
		hears: (call: HostCall) => Effect.asVoid(faults.reaches(call)),
		holdsNext: (call: HostCall, at?: HoldPoint) => faults.holdsNext(call, at ?? "before it runs"),
		letsGo: (call: HostCall) =>
			Effect.sync(() => world.tell(`the server lets the held ${call} go`)).pipe(
				Effect.andThen(faults.letsGo(call)),
				Effect.andThen(isAccountCall(call) ? settleScreens(world) : catchUp(world)),
			),
		makesAdmin: (person: Person, admin: boolean) => Effect.sync(() => people.makesAdmin(person, admin)),
		renames: (person: Person, name: string) => Effect.sync(() => people.renames(person, name)),
		stopsAnswering: (call: HostCall) => faults.breaks(call),
		stopsCoaching: (coach: Person) => Effect.sync(() => people.coaches(coach, [])),
		timesAsked: (call: HostCall) => Effect.sync(() => faults.timesAsked(call)),
		tracesOf: (action: string) =>
			Effect.sync(() => {
				const { spans } = world.host.spans;
				const clicks = spans.filter(({ name }) => name === action);
				return clicks.map(({ traceId }) =>
					spans.filter((span) => span.traceId === traceId && span.name.startsWith("Notes.")).map(({ name }) => name),
				);
			}),
	};
}
