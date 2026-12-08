import { Context, Effect } from "effect";
import { HttpRouter, type HttpServerError, type HttpServerRequest, type HttpServerResponse } from "effect/http";
import type { RequestBodyTooLarge } from "@shivaedev/http/server/boundedBody.ts";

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

export const mountRoutes = HttpRouter.use((router) =>
	Effect.gen(function* () {
		const handler = yield* AuthRouteHandler;
		yield* router.add("*", `${handler.basePath ?? "/api/auth"}/*`, handler.handle);
	}),
);
