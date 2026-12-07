import { Effect, Option } from "effect";
import { Headers, HttpMiddleware, HttpRouter, HttpServerRequest, type HttpServerResponse } from "effect/http";
import { localTransport } from "@shivaedev/identity/server/adapters/local.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { refusedOrigin, trustedOrigin } from "#trustedOrigin.ts";

interface Origins {
	readonly declared: readonly string[];
	readonly native: readonly string[];
}

function authPath(url: string) {
	const path = url.split("?")[0] ?? "";
	return path === "/api/auth" || path.startsWith("/api/auth/");
}

// A native origin authenticates with its bearer session only, so it gets no credentials and loses the browser's cookie before the route runs.
const answered = Effect.fnUntraced(function* <A, R>(
	effect: Effect.Effect<HttpServerResponse.HttpServerResponse, A, R>,
	{ declared, native }: Origins,
) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const origin = request.headers.origin ?? "";
	const bearer = native.includes(origin);
	if (!(bearer || trustedOrigin(origin, declared))) {
		return yield* effect;
	}
	const transport = bearer ? request.modify({ headers: Headers.remove(request.headers, "cookie") }) : request;
	return yield* HttpMiddleware.cors({ allowedOrigins: [origin], credentials: !bearer, exposedHeaders: bearer ? ["set-auth-token"] : [] })(
		effect,
	).pipe(Effect.provideService(HttpServerRequest.HttpServerRequest, transport));
});

// It is global, so it also sees requests no route matches by method, and a route registered only for GET still has its preflight answered.
export function hostCors(trustedProxy: string | undefined) {
	return HttpRouter.middleware(
		Effect.gen(function* () {
			const policy = Option.getOrUndefined(yield* Effect.serviceOption(SessionPolicy));
			const origins: Origins = { declared: policy?.origin.trustedOrigins ?? [], native: policy?.nativeOrigins ?? [] };
			const allowed = localTransport(trustedProxy, [...origins.native, ...origins.declared]);
			return (effect) =>
				Effect.gen(function* () {
					const request = yield* HttpServerRequest.HttpServerRequest;
					const guarded = request.method === "OPTIONS" || (authPath(request.url) && policy?.nativeOrigins !== undefined);
					return guarded && !allowed(request) ? refusedOrigin() : yield* answered(effect, origins);
				});
		}),
		{ global: true },
	);
}
