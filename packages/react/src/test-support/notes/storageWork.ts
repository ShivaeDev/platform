import { Effect, Stream, SubscriptionRef } from "effect";
import type { ScreenSignal, ScreenSignalState } from "@shivaedev/test-story/server/screenSignal.ts";

function either({ pending }: ScreenSignalState, asked: number): ScreenSignalState {
	return { pending: pending || asked > 0 };
}

// The browser's locks, which the window of a test does not have, and what the page still does with its storage.
export const storageWork = Effect.gen(function* () {
	const asked = yield* SubscriptionRef.make(0);
	function counts(change: number) {
		return SubscriptionRef.update(asked, (count) => count + change);
	}
	// Whoever asked the storage goes on first, and may ask for more.
	function during<A, E>(work: Effect.Effect<A, E>) {
		return Effect.acquireUseRelease(
			counts(1),
			() => work,
			() => Effect.forkDetach(Effect.andThen(Effect.yieldNow, counts(-1))),
		);
	}
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			const before = Object.getOwnPropertyDescriptor(navigator, "locks");
			Object.defineProperty(navigator, "locks", {
				configurable: true,
				value: { request: (_name: string, run: () => unknown) => Effect.runPromise(during(Effect.andThen(Effect.yieldNow, Effect.sync(run)))) },
			});
			return before;
		}),
		(before) =>
			Effect.sync(() => (before === undefined ? Reflect.deleteProperty(navigator, "locks") : Object.defineProperty(navigator, "locks", before))),
	);
	return {
		during,
		whileBusy: (activity: ScreenSignal): ScreenSignal =>
			Object.assign(Stream.zipLatestWith(activity, SubscriptionRef.changes(asked), either), {
				current: Effect.zipWith(activity.current, SubscriptionRef.get(asked), either),
			}),
	};
});

export type StorageWork = Effect.Success<typeof storageWork>;
