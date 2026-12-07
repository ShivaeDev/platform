import { Effect, Option } from "effect";
import { type Headers, HttpMiddleware, HttpRouter, HttpServerRequest } from "effect/http";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { refusedOrigin, trustedOrigin } from "#trustedOrigin.ts";

function preflight(method: string, headers: Headers.Headers) {
	return method === "OPTIONS" && headers["access-control-request-method"] !== undefined;
}

// Global middleware also sees requests no route matches by method, so a route registered for GET still has its preflight answered. RPC and auth
// keep nativeClientOrigins, which admits bundled clients' bearer origins as well.
export function hostCors(rpcPath: HttpRouter.PathInput | undefined) {
	return HttpRouter.middleware(
		Effect.gen(function* () {
			const trusted = Option.getOrUndefined(yield* Effect.serviceOption(SessionPolicy))?.origin.trustedOrigins ?? [];
			return (effect) =>
				Effect.gen(function* () {
					const request = yield* HttpServerRequest.HttpServerRequest;
					const path = request.url.split("?")[0] ?? "";
					if (path === rpcPath || path === "/api/auth" || path.startsWith("/api/auth/")) {
						return yield* effect;
					}
					const origin = request.headers.origin;
					if (origin !== undefined && trustedOrigin(origin, trusted)) {
						return yield* HttpMiddleware.cors({ allowedOrigins: [origin], credentials: true })(effect);
					}
					return preflight(request.method, request.headers) ? refusedOrigin() : yield* effect;
				});
		}),
		{ global: true },
	);
}
