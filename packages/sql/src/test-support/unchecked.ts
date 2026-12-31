import type { Effect } from "effect";

// Calls a method as code without types would, to see that it refuses the input itself.
export function unchecked<E, R>(method: (...input: never) => Effect.Effect<unknown, E, R>) {
	return (...input: readonly unknown[]): Effect.Effect<unknown, E, R> => Reflect.apply(method, undefined, input);
}
