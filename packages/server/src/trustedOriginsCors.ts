import { Effect } from "effect";
import { type Headers, HttpMiddleware, HttpRouter, HttpServerRequest } from "effect/http";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { refusedOrigin, trustedOrigin } from "#trustedOrigin.ts";

export interface TrustedOriginsCorsOptions {
	readonly exposedHeaders?: readonly string[];
	readonly headers?: readonly string[];
	readonly maxAge?: number;
	readonly methods: readonly string[];
}

export function trustedOriginsCors(options: TrustedOriginsCorsOptions) {
	return HttpRouter.middleware(
		Effect.gen(function* () {
			const trusted = (yield* SessionPolicy).origin.trustedOrigins ?? [];
			return (effect) =>
				Effect.gen(function* () {
					const request = yield* HttpServerRequest.HttpServerRequest;
					const origin = request.headers.origin;
					if (origin !== undefined && trustedOrigin(origin, trusted)) {
						return yield* HttpMiddleware.cors(corsOptions(options, origin))(effect);
					}
					// A preflight is never a real call, so refusing it costs other callers nothing and keeps it from the handler.
					return preflight(request.method, request.headers) ? refusedOrigin() : yield* effect;
				});
		}),
	).layer;
}

function preflight(method: string, headers: Headers.Headers) {
	return method === "OPTIONS" && headers["access-control-request-method"] !== undefined;
}

function corsOptions(options: TrustedOriginsCorsOptions, origin: string) {
	return {
		allowedHeaders: options.headers ?? [],
		allowedMethods: options.methods,
		allowedOrigins: [origin],
		credentials: true,
		exposedHeaders: options.exposedHeaders ?? [],
		...(options.maxAge === undefined ? {} : { maxAge: options.maxAge }),
	};
}
