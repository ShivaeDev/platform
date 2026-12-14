import { Context, Effect, Option } from "effect";
import { HttpRouter, type HttpServerError, type HttpServerRequest, type HttpServerResponse } from "effect/http";
import type { RequestBodyTooLarge } from "@shivaedev/http/server/boundedBody.ts";
import { localAuthGuard } from "#server/adapters/local.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";

export class AuthRouteHandler extends Context.Service<
	AuthRouteHandler,
	{
		readonly basePath?: `/${string}` | "" | undefined;
		readonly handle: Effect.Effect<
			HttpServerResponse.HttpServerResponse,
			HttpServerError.HttpServerError | HttpServerError.RequestError | RequestBodyTooLarge,
			HttpServerRequest.HttpServerRequest
		>;
	}
>()("@shivaedev/identity/AuthRouteHandler") {}

// With native origins the route serves bearer sessions, so every method with a session is held to the transport /rpc requires.
export const mountRoutes = HttpRouter.use((router) =>
	Effect.gen(function* () {
		const handler = yield* AuthRouteHandler;
		const policy = Option.getOrUndefined(yield* Effect.serviceOption(SessionPolicy));
		const native = policy?.nativeOrigins;
		const handle = native === undefined ? handler.handle : localAuthGuard(handler.handle, [...native, ...(policy?.origin.trustedOrigins ?? [])]);
		yield* router.add("*", `${handler.basePath ?? "/api/auth"}/*`, handle);
	}),
);
