import { Effect } from "effect";
import type { StoreCall } from "#test/notes/Store.ts";
import type { HoldPoint } from "#test/notes/storeFaults.ts";
import type { World } from "#test/notes/story.ts";

export function serverVerbs({ browsers, host: { faults }, tell }: World) {
	const settled = Effect.suspend(() =>
		Effect.forEach(
			[...browsers.values()].flatMap(({ tabs }) => tabs),
			({ driver }) => driver.settle(),
		),
	);
	return {
		answersAgain: () => faults.recovers,
		holdsNext: (call: StoreCall, at?: HoldPoint) => faults.holdsNext(call, at ?? "before it runs"),
		letsGo: (call: StoreCall) =>
			Effect.sync(() => tell(`the server lets the held ${call} go`)).pipe(Effect.andThen(faults.letsGo(call)), Effect.andThen(settled)),
		stopsAnswering: (call: StoreCall) => faults.breaks(call),
	};
}
