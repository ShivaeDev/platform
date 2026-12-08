import { Effect, Option } from "effect";
import { HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { type MountedAuth, type MountRouteOptions, response } from "#server/better-auth/adapters/response.ts";
import { clientIpHeaders } from "#server/better-auth/clientIpHeaders.ts";
import { providerFailure } from "#server/providerFailure.ts";

export function authRouteHandler(auth: MountedAuth, options: MountRouteOptions) {
	const setClientIp = clientIpHeaders(options);
	return Effect.gen(function* () {
		const span = yield* Effect.option(Effect.currentSpan);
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
		});
	}).pipe(
		Effect.catchTag("AuthUnavailable", () =>
			Effect.succeed(HttpServerResponse.text("Authentication is temporarily unavailable", { status: HttpStatus.fromLiteral("ServiceUnavailable") })),
		),
	);
}
