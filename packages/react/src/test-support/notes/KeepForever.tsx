import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useAction } from "#client/resultState.ts";

const keep = { run: (_: undefined) => Effect.promise(() => navigator.storage.persist()), runtime: Atom.runtime(Layer.empty) };

// Asks the browser never to clear the notes. A person loses nothing when it fails, so the app does not say so.
export function KeepForever() {
	const keeping = useAction(keep, { silent: true });
	return (
		<button onClick={() => keeping.dispatch(undefined)} type="button">
			Keep my notes on this device
		</button>
	);
}
