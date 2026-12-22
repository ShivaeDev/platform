import { Effect, Layer, Scope } from "effect";
import { tellParent } from "#test/app-host/tellParent.ts";

export function observeFinalizers(names: ReadonlyMap<object, string>): Layer.MemoMap {
	const memo = Layer.makeMemoMapUnsafe();
	const observed: Layer.MemoMap = {
		"~effect/Layer/MemoMap": "~effect/Layer/MemoMap",
		get: (layer, scope) => memo.get(layer, scope),
		getOrElseMemoize: (layer, scope, build) =>
			memo.getOrElseMemoize(layer, scope, (_, owned) =>
				Effect.gen(function* () {
					const name = names.get(layer);
					if (name !== undefined) {
						// Registered first, this observation runs after the layer releases its resources.
						yield* Scope.addFinalizer(owned, tellParent({ _tag: "Closed", what: name }));
					}
					return yield* build(observed, owned);
				}),
			),
	};
	return observed;
}
