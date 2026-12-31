import { Effect, Layer } from "effect";
import * as Socket from "effect/socket/Socket";

const NAME = "@shivaedev/contract/EarlySocket";
const EarlySocket = Symbol.for(NAME);
const page: typeof globalThis & { [EarlySocket]?: WebSocket | undefined } = globalThis;

// The host writes this into the page it serves to a signed-in person, so the connection opens while the browser still loads the app's code.
export const OPENS_SOCKET = `globalThis[Symbol.for(${JSON.stringify(NAME)})]=new WebSocket("/rpc")`;

// Only the page's first connection can be the early one, because that one began with the session the page was served for.
export const pageSocketConstructor = Layer.effect(
	Socket.WebSocketConstructor,
	Effect.map(Socket.WebSocketConstructor, (open): Socket.WebSocketConstructor["Service"] => (url, options) => {
		const early = page[EarlySocket];
		page[EarlySocket] = undefined;
		return early !== undefined && early.url === url && early.readyState <= WebSocket.OPEN ? early : open(url, options);
	}),
).pipe(Layer.provide(Socket.layerWebSocketConstructorGlobal));
