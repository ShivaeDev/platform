import { Context, Effect } from "effect";
import { Socket } from "effect/socket";

export const GatewayTransport = Context.Reference<{
	readonly open: (url: string) => Effect.Effect<Socket.Socket>;
}>("@shivaedev/discord/GatewayTransport", {
	defaultValue: () => ({
		open: (url) => Socket.makeWebSocket(url).pipe(Effect.provide(Socket.layerWebSocketConstructorGlobal)),
	}),
});
