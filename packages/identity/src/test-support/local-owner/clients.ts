import * as NodeWs from "@effect/platform-node/NodeWS";
import { Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";
import { authenticateSocket } from "@shivaedev/contract/socketAuthentication.ts";
import { Api } from "#test/local-owner/api.ts";

export function httpClient(url: string, token?: string) {
	const protocol = RpcClient.layerProtocolHttp({
		transformClient: (client) =>
			HttpClient.mapRequest(client, HttpClientRequest.setHeaders(token === undefined ? {} : { authorization: `Bearer ${token}` })),
		url,
	}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
	return Effect.flatMap(Layer.build(protocol), (services) => RpcClient.make(Api).pipe(Effect.provideContext(services)));
}

export const socketClient = Effect.fnUntraced(function* (url: string, token: string, origin?: string) {
	const webSocketConstructor = Layer.succeed(Socket.WebSocketConstructor, (address, protocols) => {
		if (protocols !== undefined && typeof protocols !== "string" && !Array.isArray(protocols)) {
			throw new Error("The local client cannot set upgrade headers");
		}
		return new NodeWs.WebSocket(address, protocols, origin === undefined ? {} : { origin });
	});
	const authenticated = Layer.effect(Socket.Socket, authenticateSocket(url.replace(/^http/u, "ws"), Effect.succeed(token))).pipe(
		Layer.provide(webSocketConstructor),
	);
	const protocol = RpcClient.layerProtocolSocket().pipe(Layer.provide([authenticated, RpcSerialization.layerNdjson]));
	const services = yield* Layer.build(protocol);
	return yield* RpcClient.make(Api).pipe(Effect.provideContext(services));
});
