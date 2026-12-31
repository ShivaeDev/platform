import { Effect } from "effect";
import type { WebSocketLike } from "effect/socket/Socket";

// The app opens its socket itself, so the page's own WebSocket leads to the host of the story.
export const pageSocket = Effect.fnUntraced(function* (open: (address: string) => WebSocketLike) {
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			const page = globalThis.WebSocket;
			globalThis.WebSocket = new Proxy(page, { construct: (_, [address]) => open(String(address)) });
			return page;
		}),
		(page) =>
			Effect.sync(() => {
				globalThis.WebSocket = page;
			}),
	);
});
