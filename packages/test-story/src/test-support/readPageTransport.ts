import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { Effect, Layer } from "effect";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";

// The page's socket protocol, recording each socket it opens so a story can count and drop them.
export function readPageTransport(url: string) {
	const addresses: string[] = [];
	const sockets: Socket.WebSocketLike[] = [];
	const webSocketConstructor = Layer.effect(
		Socket.WebSocketConstructor,
		Effect.map(Socket.WebSocketConstructor, (make) => (address, options) => {
			addresses.push(address);
			const socket = make(address, options);
			sockets.push(socket);
			return socket;
		}),
	).pipe(Layer.provide(layerWebSocketConstructor));
	return {
		addresses: () => [...addresses],
		disconnect: () => {
			const socket = sockets[0];
			if (socket === undefined) {
				throw new Error("The page has no open socket");
			}
			socket.close();
		},
		protocol: RpcClient.layerProtocolSocket().pipe(
			Layer.provide(Socket.layerWebSocket(url.replace(/^http/u, "ws"))),
			Layer.provide([webSocketConstructor, RpcSerialization.layerNdjson]),
		),
	};
}
