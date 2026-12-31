import { Cause, Effect, References, Schema, Stream } from "effect";
import { HttpBody, HttpServerResponse } from "effect/http";
import { callerLogged } from "@shivaedev/identity/server/callerLogged.ts";
import { logRouteFailure } from "@shivaedev/identity/server/logRouteFailure.ts";
import { logUnreadable } from "#routeDefect.ts";

// The answer has begun as 200, so no status tells the visitor or the operator that it broke off. Effect only closes the connection.
function logBreak(cause: Cause.Cause<unknown>) {
	if (Cause.hasInterruptsOnly(cause)) {
		return Effect.void;
	}
	return Schema.isSchemaError(Cause.squash(cause)) ? logUnreadable(cause) : logRouteFailure(cause);
}

export function streamLogged(response: HttpServerResponse.HttpServerResponse, annotations: Readonly<Record<string, unknown>>) {
	const { body, headers } = response;
	if (body._tag !== "Stream") {
		return response;
	}
	const stream = Stream.unwrap(
		callerLogged(
			Effect.map(References.CurrentLogAnnotations, (known) =>
				Stream.provideService(Stream.tapCause(body.stream, logBreak), References.CurrentLogAnnotations, { ...known, ...annotations }),
			),
		),
	);
	// setBody puts the body's content type over the one that the route set.
	return HttpServerResponse.setHeaders(HttpServerResponse.setBody(response, HttpBody.stream(stream, body.contentType, body.contentLength)), headers);
}
