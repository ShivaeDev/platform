import { Effect, type Scope, Stream } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { untilReflected } from "#commandSignal.ts";
import { type Door, type Page, sentence } from "#test/notes/page.ts";
import { titles, tripWords } from "#test/trips/words.ts";

interface Plan {
	readonly by?: Door;
	readonly first?: number;
	readonly last?: number;
}

export function tripVerbs(person: string, page: (door?: Door) => Effect.Effect<Page, unknown, Scope.Scope>, tell: (line: string) => void) {
	function calls(words: string, call: (page: Page) => Effect.Effect<string, unknown>, door?: Door) {
		tell(`${person} ${words}${door === undefined ? "" : ` by ${door}`}`);
		return answered(Effect.flatMap(page(door), call), sentence);
	}
	return {
		asksForTrip: (ticket: bigint) =>
			calls(`asks for the trip with ticket ${ticket}`, ({ run, trips }) => Effect.map(run(trips.one.run({ ticket })), tripWords)),
		asksForTrips: (door?: Door) => calls("asks for the trips", ({ run, trips }) => Effect.map(run(trips.mine.run()), titles), door),
		cancelsTrip: (id: number, version: number) =>
			calls(`cancels trip ${id} as of version ${version}`, ({ run, trips }) => Effect.as(run(trips.cancel.run({ id, version })), "done")),
		hearsWeather: (ending: "breaks" | "is refused", door?: Door) => {
			const heard: string[] = [];
			return calls(
				`follows the cabin's weather, which then ${ending}`,
				({ cabin, run }) =>
					Effect.as(run(Stream.runForEach(cabin.weather.run({ ending }), (weather) => Effect.sync(() => heard.push(weather)))), "ended"),
				door,
			).pipe(Effect.map((last) => [...heard, last]));
		},
		plansTrip: (title: string, { by, first = 1, last = 7 }: Plan = {}) =>
			calls(
				`plans the trip "${title}" from day ${first} to day ${last}`,
				({ run, trips }) => Effect.map(run(untilReflected(trips.plan.run({ first, last, title }))), tripWords),
				by,
			),
		plansTripAgain: (ticket: bigint, { by, first = 1, last = 7 }: Plan = {}) =>
			calls(
				`plans the trip with ticket ${ticket} again from day ${first} to day ${last}`,
				({ run, trips }) => Effect.map(run(untilReflected(trips.again.run({ first, last, ticket }))), tripWords),
				by,
			),
		readsDoor: () => calls("asks for the cabin's door", ({ cabin, run }) => Effect.map(run(cabin.door.run()), (door) => JSON.stringify(door))),
		readsStoredDoor: () =>
			calls("asks for the cabin's door as it is stored", ({ cabin, run }) => Effect.map(run(cabin.storedDoor.run()), ({ name }) => name)),
		renamesTrip: (id: number, title: string, version: number) =>
			calls(`renames trip ${id} as of version ${version} to "${title}"`, ({ run, trips }) =>
				Effect.map(run(trips.rename.run({ id, title, version })), (next) => `now version ${next}`),
			),
	};
}
