import { Cause, Config, Effect, Layer } from "effect";
import type { SensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { type WrongSetting, wrongSetting } from "#WrongSetting.ts";

export function readableSettings<A, E, R>(
	layer: Layer.Layer<A, E, R>,
	sensitive?: SensitiveKey,
): Layer.Layer<A, E | Config.ConfigError | WrongSetting, R> {
	return Layer.catchCause(layer, (cause) =>
		Layer.unwrap(
			Effect.gen(function* () {
				const error = Cause.squash(cause);
				if (error instanceof Config.ConfigError) {
					return yield* Effect.fail(yield* wrongSetting(error, sensitive));
				}
				return yield* Effect.failCause(cause);
			}),
		),
	);
}
