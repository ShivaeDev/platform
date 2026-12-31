import { Deferred, Effect } from "effect";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";

// jsdom has no animations, so what closes is gone at once. This keeps it sliding until the story ends that.
export const slowClosing = Effect.gen(function* () {
	const over = yield* Deferred.make<void>();
	const finished = Effect.runPromise(Deferred.await(over));
	const sliding = { effect: { getComputedTiming: () => ({ endTime: 60 }) }, finished, playState: "running" };
	yield* Effect.acquireRelease(
		Effect.sync(() => Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [sliding] })),
		() => Effect.sync(() => Reflect.deleteProperty(Element.prototype, "getAnimations")),
	);
	return { ends: Effect.andThen(Deferred.succeed(over, undefined), painted) };
});
