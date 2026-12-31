import { Clock, Effect, References } from "effect";
import { SecureRandom } from "effect/crypto/SecureRandom";
import { HttpEffect, HttpRouter, HttpServerRequest } from "effect/http";
import { callerLogged } from "@shivaedev/identity/server/callerLogged.ts";
import { logDefect, streamLogged } from "#routeDefect.ts";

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
				const matched = yield* HttpRouter.RouteContext;
				const started = yield* Clock.currentTimeMillis;
				// An app's own middleware may have named the request already.
				const { requestId = yield* random.uuidV4() } = yield* References.CurrentLogAnnotations;
				const annotations = { "http.method": request.method, "http.route": matched.route.path, requestId };
				const logged = responseLogger(started, annotations);
				return yield* effect.pipe(
					Effect.tapCause(logDefect),
					Effect.map((response) => streamLogged(response, annotations)),
					Effect.annotateLogs(annotations),
					Effect.ensuring(
						// Outside its route a line shows the route itself as an address with ids, so /api/playerMessages became /api/:id.
						HttpEffect.appendPreResponseHandler((asked, response) =>
							Effect.provideService(logged(asked, response), HttpRouter.RouteContext, matched),
						),
					),
				);
			}),
	),
);
