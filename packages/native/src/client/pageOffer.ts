import { Clock, Effect } from "effect";
import { pageValue } from "#client/pageValue.ts";

// A value the page shows and the action that goes with it. Until a part offers both, and once it has stopped, the page shows the first
// value and the action is `nothing`. A screen runs the action, so the part gives it its own clock.
export function pageOffer<A, TAnswer, E>(initial: A, nothing: Effect.Effect<TAnswer, E>) {
	const shown = pageValue(initial);
	let action = nothing;
	return {
		act: Effect.suspend(() => action),
		atom: shown.atom,
		get: shown.get,
		offer: Effect.fnUntraced(function* (offered: Effect.Effect<TAnswer, E>) {
			const clock = yield* Clock.Clock;
			return yield* Effect.acquireRelease(
				Effect.sync(() => {
					action = Effect.provideService(offered, Clock.Clock, clock);
					return shown.set;
				}),
				() =>
					Effect.sync(() => {
						action = nothing;
						shown.set(initial);
					}),
			);
		}),
	};
}
