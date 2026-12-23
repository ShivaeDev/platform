import { Effect, Option, type Scope } from "effect";
import { HttpServerRequest, type HttpServerResponse } from "effect/http";
import { refusedTransport } from "@shivaedev/identity/server/adapters/local.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { bearerSocketRpc } from "#bearerSocketRpc.ts";
import type { HostSessions } from "#hostOptions.ts";
import { UnixSocketRequest } from "#UnixSocketRequest.ts";

export function socketRpc(
	handler: Effect.Effect<HttpServerResponse.HttpServerResponse, never, HttpServerRequest.HttpServerRequest | Scope.Scope>,
	policy: Extract<HostSessions<never>, { readonly policy: "loopback" }>,
	trustedProxy: string | undefined,
): Effect.Effect<HttpServerResponse.HttpServerResponse, never, HttpServerRequest.HttpServerRequest | Scope.Scope>;
export function socketRpc(
	handler: Effect.Effect<HttpServerResponse.HttpServerResponse, never, HttpServerRequest.HttpServerRequest | Scope.Scope>,
	policy: HostSessions<never>,
	trustedProxy: string | undefined,
): Effect.Effect<HttpServerResponse.HttpServerResponse, never, HttpServerRequest.HttpServerRequest | Scope.Scope | SessionPolicy>;
export function socketRpc(
	handler: Effect.Effect<HttpServerResponse.HttpServerResponse, never, HttpServerRequest.HttpServerRequest | Scope.Scope>,
	policy: HostSessions<never>,
	trustedProxy: string | undefined,
) {
	return serve(handler, policy, trustedProxy);
}

const serve = Effect.fnUntraced(function* (
	handler: Effect.Effect<HttpServerResponse.HttpServerResponse, never, HttpServerRequest.HttpServerRequest | Scope.Scope>,
	policy: HostSessions<never>,
	trustedProxy: string | undefined,
) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const nativeOrigins = Option.getOrUndefined(yield* Effect.serviceOption(SessionPolicy))?.nativeOrigins;
	const refused = (yield* UnixSocketRequest) ? Option.none() : yield* refusedTransport(trustedProxy, nativeOrigins);
	if (Option.isSome(refused)) {
		return refused.value;
	}
	if (policy.policy !== "loopback" && new URL(request.url, "http://localhost").searchParams.get("auth") === "frame") {
		return yield* bearerSocketRpc(handler);
	}
	return yield* handler;
});
