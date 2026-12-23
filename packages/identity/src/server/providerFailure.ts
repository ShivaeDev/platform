import { Cause, Effect, Schema } from "effect";
import { BoundaryWording, UNAVAILABLE_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { redact } from "@shivaedev/errors/redact.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";

export function providerFailure(cause: unknown) {
	if (Schema.is(AuthUnavailable)(cause)) {
		return Effect.fail(cause);
	}
	return Effect.andThen(
		Effect.logError("Authentication provider failed", redact(Cause.isUnknownError(cause) ? cause.cause : cause)),
		Effect.flatMap(BoundaryWording, ({ unavailable = UNAVAILABLE_WORDING }) => Effect.fail(new AuthUnavailable({ message: unavailable }))),
	);
}
