import { Effect, Layer } from "effect";
import * as Socket from "effect/socket/Socket";
import { takeEarlySocket } from "#adapters/earlySocket.ts";

const takesTheEarlySocket = Effect.gen(function* () {
	const open = yield* Socket.WebSocketConstructor;
	return Socket.WebSocketConstructor.of((url, options) => takeEarlySocket(url) ?? open(url, options));
});

export const pageWebSockets = Layer.effect(Socket.WebSocketConstructor, takesTheEarlySocket).pipe(
	Layer.provide(Socket.layerWebSocketConstructorGlobal),
);
