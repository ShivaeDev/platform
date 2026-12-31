import { Effect, Option, type Scope } from "effect";
import { HttpServerRequest, type HttpServerResponse } from "effect/http";
import { refusedTransport } from "@shivaedev/identity/server/adapters/local.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { bearerSocketRpc } from "#bearerSocketRpc.ts";

export const socketRpc = Effect.fnUntraced(function* (
	handler: Effect.Effect<HttpServerResponse.HttpServerResponse, never, HttpServerRequest.HttpServerRequest | Scope.Scope>,
	trustedProxy: string | undefined,
) {
	const policy = yield* Effect.serviceOption(SessionPolicy);
	const refusal = refusedTransport(trustedProxy, Option.getOrUndefined(policy)?.nativeOrigins);
	return Effect.gen(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest;
		const refused = yield* refusal;
		if (Option.isSome(refused)) {
			return refused.value;
		}
		const inFrame = Option.isSome(policy) && new URL(request.url, "http://localhost").searchParams.get("auth") === "frame";
		return yield* inFrame ? bearerSocketRpc(handler) : handler;
	});
});
