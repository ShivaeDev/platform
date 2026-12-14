import { Clock, Effect, Layer, Option } from "effect";
import { HttpServerRequest } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { RateLimiter } from "effect/persistence";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { Forbidden, TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { clientAddress } from "@shivaedev/http/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { localTransport } from "@shivaedev/identity/server/adapters/local.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

// The store's cleanup sleeps forever, so on the application clock a long TestClock step would wake it once per simulated minute.
const rateLimiterStore = RateLimiter.layerStoreMemory.pipe(Layer.provide(Layer.succeed(Clock.Clock, Clock.Clock.defaultValue())));
export const browserRateLimiter = RateLimiter.layer.pipe(Layer.provide(rateLimiterStore));

// Answers a refusal for a browser report from an origin that is neither the host's nor a declared native one, or from a client over its per-minute limit, and nothing otherwise.
export const browserAdmission = Effect.fnUntraced(function* (route: string, limit: number) {
	const limiter = yield* RateLimiter.RateLimiter;
	const client = yield* HostClientAddress;
	const policy = Option.getOrUndefined(yield* Effect.serviceOption(SessionPolicy));
	const allowed = localTransport(client.trustedProxy, policy?.nativeOrigins);
	const resolve = clientAddress(client);
	return Effect.gen(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest;
		if (!allowed(request)) {
			return Option.some(ProblemDetails.toResponse(problemDetails(new Forbidden({ message: "Local same-origin requests only" }))));
		}
		const { address } = yield* resolve(new Headers(request.headers));
		const accepted = yield* limiter.consume({ key: `${route}:${address ?? "unknown"}`, limit, window: "1 minute" }).pipe(Effect.isSuccess);
		return accepted
			? Option.none()
			: Option.some(ProblemDetails.toResponse(problemDetails(new TooManyRequests({ message: "Too many browser reports; try again in a minute" }))));
	});
});
