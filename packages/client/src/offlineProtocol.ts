import { Effect, Layer } from "effect";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { RpcClientDefect, RpcClientError } from "effect/rpc/RpcClientError";

const unanswered = new RpcClientError({
	reason: new RpcClientDefect({ cause: undefined, message: "A marketing page is rendered without a server and makes no requests" }),
});

// A page rendered at build time has no server to call, so every request fails at once instead of waiting on a socket that never opens, and the caller hears of it.
export function offlineProtocol(onRequest: () => void): Layer.Layer<RpcClient.Protocol> {
	const protocol = {
		codecFor: RpcSerialization.json.codecFor,
		send: () => Effect.sync(onRequest).pipe(Effect.andThen(Effect.fail(unanswered))),
		supportsAck: false,
		supportsTransferables: false,
	};
	return Layer.effect(
		RpcClient.Protocol,
		RpcClient.Protocol.make(() => Effect.succeed(protocol)),
	);
}
