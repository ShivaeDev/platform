import { type Cause, Clock, Effect } from "effect";
import { SecureRandom } from "effect/crypto/SecureRandom";
import { HttpEffect, HttpRouter, HttpServerError, HttpServerRequest } from "effect/http";

function responseLogger(started: number, annotations: Readonly<Record<string, string>>): HttpEffect.PreResponseHandler {
	return (_request, response) =>
		Effect.gen(function* () {
			const finished = yield* Clock.currentTimeMillis;
			yield* Effect.logInfo("HTTP request").pipe(
				Effect.annotateLogs({ ...annotations, "http.duration": finished - started, "http.status": response.status }),
			);
			return response;
		});
}

// A failure that the route answers on purpose and a request that was broken off have a status other than 500.
const logDefect = Effect.fnUntraced(function* (cause: Cause.Cause<unknown>) {
	const [{ status }] = yield* HttpServerError.causeResponse(cause);
	if (status === 500) {
		yield* Effect.logError("Route defect", cause);
	}
});

export const routeRequestLogging = HttpRouter.middleware(
	Effect.map(
		SecureRandom,
		(random) => (effect) =>
			Effect.gen(function* () {
				const request = yield* HttpServerRequest.HttpServerRequest;
				const { route } = yield* HttpRouter.RouteContext;
				const started = yield* Clock.currentTimeMillis;
				const requestId = yield* random.uuidV4();
				const annotations = { "http.method": request.method, "http.route": route.path, requestId };
				return yield* effect.pipe(
					Effect.tapCause((cause) => Effect.annotateLogs(logDefect(cause), annotations)),
					Effect.ensuring(HttpEffect.appendPreResponseHandler(responseLogger(started, annotations))),
				);
			}),
	),
);
