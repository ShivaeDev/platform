import { Cause, Effect } from "effect";
import { isRetryable } from "@shivaedev/errors/infrastructure.ts";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import { callerLogged } from "#server/callerLogged.ts";

// An outage passes by itself and is no bug, so it stays off the Errors page, as for an operation.
export function logRouteFailure(cause: Cause.Cause<unknown>) {
	const error = Cause.squash(cause);
	const outage = isRetryable(error) || isTransientFailure(error);
	return callerLogged(outage ? Effect.logWarning("Route infrastructure failure", cause) : Effect.logError("Route defect", cause));
}
