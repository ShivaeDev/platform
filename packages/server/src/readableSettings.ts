import { Effect, Layer } from "effect";
import { type WrongSetting, wrongSetting } from "#WrongSetting.ts";

export function readableSettings<A, E, R>(layer: Layer.Layer<A, E, R>): Layer.Layer<A, E | WrongSetting, R> {
	return Layer.catch(layer, (error) => Layer.unwrap(Effect.fail(wrongSetting(error))));
}
