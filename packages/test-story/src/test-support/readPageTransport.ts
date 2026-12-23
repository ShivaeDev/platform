import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { Effect, Layer } from "effect";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";

// The page's socket protocol, recording each socket it opens so a story can count them.
export function readPageTransport(url: string) {
	const addresses: string[] = [];
	const webSocketConstructor = Layer.effect(
		Socket.WebSocketConstructor,
		Effect.map(Socket.WebSocketConstructor, (make) => (address, options) => {
			addresses.push(address);
			return make(address, options);
		}),
	).pipe(Layer.provide(layerWebSocketConstructor));
	return {
		addresses: () => [...addresses],
		protocol: RpcClient.layerProtocolSocket().pipe(
			Layer.provide(Socket.layerWebSocket(url.replace(/^http/u, "ws"))),
			Layer.provide([webSocketConstructor, RpcSerialization.layerNdjson]),
		),
	};
}
