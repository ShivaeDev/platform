import { Clock, Effect, Layer, Option } from "effect";
import { HttpServerRequest, HttpServerRespondable, type HttpServerResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { type RequestRejection, type ServerFailure, TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import { clientAddress } from "@shivaedev/http/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { refusedTransport } from "@shivaedev/identity/server/adapters/local.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

type Refusal = RequestRejection | ServerFailure | HttpServerRespondable.Respondable;

// The store's cleanup sleeps forever, so on the application clock a long TestClock step would wake it once per simulated minute.
const rateLimiterStore = RateLimiter.layerStoreMemory.pipe(Layer.provide(Layer.succeed(Clock.Clock, Clock.Clock.defaultValue())));
export const browserRateLimiter = RateLimiter.layer.pipe(Layer.provide(rateLimiterStore));

// A browser may report from the host's own origin or a declared native one, and only so often in a minute.
export const browserAdmission = Effect.fnUntraced(function* (route: string, limit: number) {
	const limiter = yield* RateLimiter.RateLimiter;
	const client = yield* HostClientAddress;
	const policy = Option.getOrUndefined(yield* Effect.serviceOption(SessionPolicy));
	const resolve = clientAddress(client);
	return <R>(received: Effect.Effect<HttpServerResponse.HttpServerResponse, Refusal, R>) =>
		Effect.gen(function* () {
			const request = yield* HttpServerRequest.HttpServerRequest;
			const refused = yield* refusedTransport(client.trustedProxy, policy?.nativeOrigins);
			if (Option.isSome(refused)) {
				return refused.value;
			}
			const { address } = yield* resolve(new Headers(request.headers));
			yield* limiter
				.consume({ key: `${route}:${address ?? "unknown"}`, limit, window: "1 minute" })
				.pipe(Effect.mapError(() => new TooManyRequests({ message: "Too many browser reports; try again in a minute" })));
			return yield* received;
		}).pipe(
			Effect.catch((refusal) =>
				HttpServerRespondable.isRespondable(refusal) ? HttpServerRespondable.toResponse(refusal) : Effect.succeed(problemResponse(refusal)),
			),
		);
});
