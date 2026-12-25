import { Effect, Option } from "effect";

// The guard that knows the caller has left before a failed call is logged, but its mark on the call's span stays.
export function callerLogged<A, E, R>(log: Effect.Effect<A, E, R>) {
	return Effect.flatMap(Effect.option(Effect.currentSpan), (span) => {
		const userId = Option.getOrUndefined(span)?.attributes.get("user.id");
		return userId === undefined ? log : Effect.annotateLogs(log, { userId });
	});
}
