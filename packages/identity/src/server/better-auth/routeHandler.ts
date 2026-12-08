import { ByteSize, Effect, Option } from "effect";
import { HttpIncomingMessage, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { DEFAULT_MAX_BODY_SIZE } from "@shivaedev/http/server/boundedBody.ts";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { type MountedAuth, type MountRouteOptions, response } from "#server/better-auth/adapters/response.ts";
import { clientIpHeaders } from "#server/better-auth/clientIpHeaders.ts";
import { providerFailure } from "#server/providerFailure.ts";

// The application host's default, so a mount served by its own HttpServer still accepts sign-up and sign-in bodies.
const DEFAULT_BODY_SIZE = ByteSize.bytes(DEFAULT_MAX_BODY_SIZE);

export function authRouteHandler(auth: MountedAuth, options: MountRouteOptions) {
	const setClientIp = clientIpHeaders(options);
	const client = { clientIpHeader: options.clientIpHeader, trustedProxy: options.trustedProxy };
	return Effect.gen(function* () {
		const span = yield* Effect.option(Effect.currentSpan);
		const limit = yield* HttpIncomingMessage.MaxBodySize;
		return yield* fetchRoute((web, address) => {
			const clientIp = setClientIp(web, address);
			if (Option.isSome(span)) {
				span.value.attribute("auth.rate_limit.address", clientIp.address);
				span.value.attribute("auth.rate_limit.address_source", clientIp.source);
			}
			return response(auth, web, options).pipe(
				Effect.catchTag("Forbidden", (error) =>
					Effect.succeed(Response.json({ message: error.message }, { status: HttpStatus.fromLiteral("Forbidden") })),
				),
				Effect.catch(providerFailure),
			);
		}).pipe(Effect.provideService(HostClientAddress, client), Effect.provideService(HttpIncomingMessage.MaxBodySize, limit ?? DEFAULT_BODY_SIZE));
	}).pipe(
		Effect.catchTag("AuthUnavailable", () =>
			Effect.succeed(HttpServerResponse.text("Authentication is temporarily unavailable", { status: HttpStatus.fromLiteral("ServiceUnavailable") })),
		),
	);
}
