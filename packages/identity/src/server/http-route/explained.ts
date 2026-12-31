import { Cause, Effect } from "effect";
import { isRetryable } from "@shivaedev/errors/infrastructure.ts";
import { isServerFailure, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { callerLogged } from "#server/callerLogged.ts";

// The caller hears only that the server failed, so the log says why. An outage passes by itself and is no bug, as for an operation. A session
// provider that is down logs that itself, so only the handler's own failures come through here.
export function explained<A, E, R>(handler: Effect.Effect<A, E, R>) {
	return handler.pipe(
		Effect.tapError((error) => (isServerFailure(error) ? callerLogged(Effect.logError("Route defect", Cause.fail(error))) : Effect.void)),
		Effect.catchIf(isRetryable, (error) =>
			Effect.andThen(
				callerLogged(Effect.logWarning("Route infrastructure failure", Cause.fail(error))),
				Effect.fail(new ServiceUnavailable({ message: "Unavailable" })),
			),
		),
	);
}
