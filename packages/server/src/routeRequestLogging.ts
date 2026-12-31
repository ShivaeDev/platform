import { Clock, Effect, References } from "effect";
import { SecureRandom } from "effect/crypto/SecureRandom";
import { HttpEffect, HttpRouter, HttpServerRequest } from "effect/http";
import { callerLogged } from "@shivaedev/identity/server/callerLogged.ts";
import { rememberRoute } from "#requestRoute.ts";
import { logDefect } from "#routeDefect.ts";
import { streamLogged } from "#streamLogged.ts";

function responseLogger(started: number, annotations: Readonly<Record<string, unknown>>): HttpEffect.PreResponseHandler {
	return (_request, response) =>
		Effect.gen(function* () {
			const finished = yield* Clock.currentTimeMillis;
			yield* callerLogged(Effect.logInfo("HTTP request")).pipe(
				Effect.annotateLogs({ ...annotations, "http.duration": finished - started, "http.status": response.status }),
			);
			return response;
		});
}

export const routeRequestLogging = HttpRouter.middleware(
	Effect.map(
		SecureRandom,
		(random) => (effect) =>
			Effect.gen(function* () {
				const request = yield* HttpServerRequest.HttpServerRequest;
				const { route } = yield* HttpRouter.RouteContext;
				rememberRoute(request, route.path);
				const started = yield* Clock.currentTimeMillis;
				// An app's own middleware may have named the request already.
				const { requestId = yield* random.uuidV4() } = yield* References.CurrentLogAnnotations;
				const annotations = { "http.method": request.method, "http.route": route.path, requestId };
				return yield* effect.pipe(
					Effect.tapCause(logDefect),
					Effect.map((response) => streamLogged(response, annotations)),
					Effect.annotateLogs(annotations),
					Effect.ensuring(HttpEffect.appendPreResponseHandler(responseLogger(started, annotations))),
				);
			}),
	),
);
