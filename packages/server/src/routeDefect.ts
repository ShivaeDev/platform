import { Cause, Effect, Schema, Stream } from "effect";
import { HttpBody, HttpServerError, HttpServerResponse } from "effect/http";
import { callerLogged } from "@shivaedev/identity/server/callerLogged.ts";

const isSignedIn = Effect.match(Effect.currentSpan, { onFailure: () => false, onSuccess: ({ attributes }) => attributes.has("user.id") });

// A failure that the route answers on purpose and a request that was broken off have a status other than 500. A value that does not fit its
// Schema answers 400, whether the visitor sent it or a stored row no longer decodes. A stranger can send one at will, so only somebody who
// is signed in puts it on the Errors page.
export const logDefect = Effect.fnUntraced(function* (cause: Cause.Cause<unknown>) {
	const [{ status }] = yield* HttpServerError.causeResponse(cause);
	if (status === 500) {
		yield* Effect.logError("Route defect", cause);
	} else if (Schema.isSchemaError(Cause.squash(cause))) {
		yield* Effect.logWithLevel((yield* isSignedIn) ? "Error" : "Warn")("Route could not read a value", cause);
	}
}, callerLogged);

// A download that breaks off half way has already answered 200, and Effect only closes the connection.
export function streamLogged(response: HttpServerResponse.HttpServerResponse, annotations: Readonly<Record<string, unknown>>) {
	const { body, headers } = response;
	if (body._tag !== "Stream") {
		return response;
	}
	const stream = Stream.tapCause(body.stream, (cause) => Effect.annotateLogs(logDefect(cause), annotations));
	return HttpServerResponse.setHeaders(HttpServerResponse.setBody(response, HttpBody.stream(stream, body.contentType, body.contentLength)), headers);
}
