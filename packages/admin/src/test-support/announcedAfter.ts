import { Context, Effect, Queue } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { type Key, readKeys } from "@shivaedev/changes/keys.ts";

// The host writes these rows after it has answered, so a story waits until they have been announced.
export const announcedAfter = Effect.fnUntraced(function* (host: Context.Context<Reactivity.Reactivity>, key: Key) {
	const announced = yield* Queue.unbounded<void>();
	const reactivity = Context.get(host, Reactivity.Reactivity);
	yield* Effect.acquireRelease(
		Effect.sync(() => reactivity.registerUnsafe(readKeys([key]), () => Queue.offerUnsafe(announced, undefined))),
		(stop) => Effect.sync(stop),
	);
	return <A, E, R>(act: Effect.Effect<A, E, R>) => Queue.clear(announced).pipe(Effect.andThen(act), Effect.tap(Queue.take(announced)));
});
