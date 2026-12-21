import { Effect, References, Tracer } from "effect";
import { HttpClient } from "effect/http";

export type TracingSwitch = "traced" | "TracerDisabledWhen" | "TracerEnabled off" | "DisablePropagation" | "TracerPropagationEnabled off";

export function switched<A, E, R>(effect: Effect.Effect<A, E, R>, tracing: TracingSwitch) {
	switch (tracing) {
		case "traced":
			return effect;
		case "TracerDisabledWhen":
			return effect.pipe(Effect.provideService(HttpClient.TracerDisabledWhen, () => true));
		case "TracerEnabled off":
			return effect.pipe(Effect.provideService(References.TracerEnabled, false));
		case "DisablePropagation":
			return effect.pipe(Effect.provideService(Tracer.DisablePropagation, true));
		case "TracerPropagationEnabled off":
			return effect.pipe(Effect.provideService(HttpClient.TracerPropagationEnabled, false));
	}
}
