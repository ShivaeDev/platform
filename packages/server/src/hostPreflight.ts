import { Effect, Layer } from "effect";
import { readableSettings } from "#readableSettings.ts";
import { redactingDiagnostics } from "#redactingDiagnostics.ts";

export function hostPreflight<TServices, TError, TRequirements, TSensitiveError, TSensitiveRequirements>(
	startup: Layer.Layer<TServices, TError, TRequirements> | undefined,
	sensitive: Effect.Effect<(key: string) => boolean, TSensitiveError, TSensitiveRequirements>,
) {
	return Layer.mergeAll(
		Layer.empty,
		...(startup === undefined
			? []
			: [Layer.unwrap(Effect.map(sensitive, (policy) => startup.pipe(Layer.provide(redactingDiagnostics(policy)), readableSettings)))]),
	);
}
