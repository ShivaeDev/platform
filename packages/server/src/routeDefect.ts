import { Cause, Effect, Schema } from "effect";
import { HttpServerError } from "effect/http";
import { callerLogged } from "@shivaedev/identity/server/callerLogged.ts";

const isSignedIn = Effect.match(Effect.currentSpan, { onFailure: () => false, onSuccess: ({ attributes }) => attributes.has("user.id") });

// A stranger can send a value that does not fit at will, so only somebody who is signed in puts it on the Errors page.
export const logUnreadable = Effect.fnUntraced(function* (cause: Cause.Cause<unknown>) {
	yield* Effect.logWithLevel((yield* isSignedIn) ? "Error" : "Warn")("Route could not read a value", cause);
}, callerLogged);

// Any other status is an answer that the route gave on purpose, or a visitor who left.
export const logDefect = Effect.fnUntraced(function* (cause: Cause.Cause<unknown>) {
	const [{ status }] = yield* HttpServerError.causeResponse(cause);
	if (Schema.isSchemaError(Cause.squash(cause))) {
		yield* logUnreadable(cause);
	} else if (status === 500) {
		yield* callerLogged(Effect.logError("Route defect", cause));
	}
});
