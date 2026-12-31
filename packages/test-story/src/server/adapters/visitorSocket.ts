import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Socket from "effect/socket/Socket";

interface Handshake {
	readonly headers: Headers;
	readonly url: string;
}

// A client makes its socket at once, and each new connection carries the cookies that the visitor has at that moment.
export function visitorSocket(handshake: (path: string) => Effect.Effect<Handshake>): Layer.Layer<Socket.WebSocketConstructor> {
	return Layer.effect(
		Socket.WebSocketConstructor,
		Effect.gen(function* () {
			const dial = yield* Socket.WebSocketConstructor;
			const story = yield* Effect.context();
			return (address: string) => {
				const { headers, url } = Effect.runSyncWith(story)(handshake(new URL(address).pathname));
				return dial(url, { headers: Object.fromEntries(headers) });
			};
		}),
	).pipe(Layer.provide(layerWebSocketConstructor));
}
