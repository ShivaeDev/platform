import { Clock, Effect } from "effect";

// Libraries such as Better Auth and JOSE read JavaScript dates outside the Effect runtime, so a story's TestClock reaches them only through Date.
export function withControlledDate<A, E, R>(effect: Effect.Effect<A, E, R>, now?: () => number) {
	return Effect.scoped(
		Effect.gen(function* () {
			const clock = yield* Clock.Clock;
			const read = now ?? (() => clock.currentTimeMillisUnsafe());
			// A jittered wait leaves the TestClock between two milliseconds, where Date never is and Effect's own clock throws.
			function current() {
				return Math.floor(read());
			}
			yield* Effect.acquireRelease(
				Effect.sync(() => {
					const original = globalThis.Date;
					globalThis.Date = new Proxy(original, {
						apply: () => new original(current()).toString(),
						construct: (target, args) => Reflect.construct(target, args.length === 0 ? [current()] : args),
						get: (target, property, receiver) => (property === "now" ? current : Reflect.get(target, property, receiver)),
					});
					return original;
				}),
				(original) =>
					Effect.sync(() => {
						globalThis.Date = original;
					}),
			);
			return yield* effect;
		}),
	);
}
