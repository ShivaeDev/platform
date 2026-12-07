import { Clock, Effect, Layer, Option } from "effect";
import { HttpServerRequest } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { RateLimiter } from "effect/persistence";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { Forbidden, TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { localTransport, trustedProxyPeer } from "@shivaedev/identity/server/adapters/local.ts";

// The store's cleanup sleeps forever, so on the application clock a long TestClock step would wake it once per simulated minute.
const rateLimiterStore = RateLimiter.layerStoreMemory.pipe(Layer.provide(Layer.succeed(Clock.Clock, Clock.Clock.defaultValue())));
export const browserRateLimiter = RateLimiter.layer.pipe(Layer.provide(rateLimiterStore));

// Answers a refusal for a browser report from another origin or from a client over its per-minute limit, and nothing otherwise.
export const browserAdmission = Effect.fnUntraced(function* (route: string, trustedProxy: string | undefined, limit: number) {
	const limiter = yield* RateLimiter.RateLimiter;
	const allowed = localTransport(trustedProxy);
	const trusted = trustedProxyPeer(trustedProxy);
	return Effect.gen(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest;
		if (!allowed(request)) {
			return Option.some(ProblemDetails.toResponse(problemDetails(new Forbidden({ message: "Local same-origin requests only" }))));
		}
		const peer = Option.getOrElse(request.remoteAddress, () => "unknown");
		const client = trusted(peer) ? (request.headers["x-real-ip"] ?? peer) : peer;
		const accepted = yield* limiter.consume({ key: `${route}:${client}`, limit, window: "1 minute" }).pipe(Effect.isSuccess);
		return accepted
			? Option.none()
			: Option.some(ProblemDetails.toResponse(problemDetails(new TooManyRequests({ message: "Too many browser reports; try again in a minute" }))));
	});
});
