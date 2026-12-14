import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";

// A global layer cannot be taken back, so this module adds one that builds what the running story registered.
let registered: Layer.Layer<never> = Layer.empty;
Atom.runtime.addGlobalLayer(Layer.suspend(() => registered));

export function registerLayer(layer: Layer.Layer<never>) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			registered = layer;
		}),
		() =>
			Effect.sync(() => {
				registered = Layer.empty;
			}),
	);
}
