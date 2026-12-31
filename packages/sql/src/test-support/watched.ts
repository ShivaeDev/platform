import { Effect } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { type Key, readKeys } from "@shivaedev/changes/keys.ts";

// Readers that wait for a change, and the names of those that woke up since the last look.
export const watched = Effect.fnUntraced(function* (readers: Readonly<Record<string, Key | string>>, woken: string[] = []) {
	const reactivity = yield* Reactivity.Reactivity;
	for (const [name, key] of Object.entries(readers)) {
		const stop = reactivity.registerUnsafe(typeof key === "string" ? [key] : readKeys([key]), () => woken.push(name));
		yield* Effect.addFinalizer(() => Effect.sync(stop));
	}
	return () => woken.splice(0);
});

export const throwingReader = Effect.fnUntraced(function* (key: Key) {
	const reactivity = yield* Reactivity.Reactivity;
	const stop = reactivity.registerUnsafe(readKeys([key]), () => {
		throw new Error("reader threw");
	});
	yield* Effect.addFinalizer(() => Effect.sync(stop));
});
