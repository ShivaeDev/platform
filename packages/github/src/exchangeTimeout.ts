import { Effect } from "effect";

// GitHub answers API calls within seconds, so a response or body still missing after thirty has hung and would hold its caller forever.
export function exchangeTimeout<TTimeout>(timedOut: () => TTimeout) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.timeoutOrElse(effect, { duration: "30 seconds", orElse: () => Effect.fail(timedOut()) });
}
