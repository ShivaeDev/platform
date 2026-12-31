import { Cause, Effect } from "effect";
import { isRetryable } from "@shivaedev/errors/infrastructure.ts";
import { isServerFailure, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { logRouteFailure } from "#server/logRouteFailure.ts";

// The caller hears only that the server failed, so the log says why. The session lookup before the handler logs its own failure.
export function failuresLogged<A, E, R>(handler: Effect.Effect<A, E, R>) {
	return handler.pipe(
		Effect.tapError((error) => (isServerFailure(error) || isRetryable(error) ? logRouteFailure(Cause.fail(error)) : Effect.void)),
		Effect.catchIf(isRetryable, () => Effect.fail(new ServiceUnavailable({ message: "Unavailable" }))),
	);
}
