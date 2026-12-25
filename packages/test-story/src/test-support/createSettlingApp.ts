import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { Deferred, Effect, SubscriptionRef } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { ReadPage } from "#test/readPageHost.ts";

export const createSettlingApp = Effect.fn("Story.createSettlingApp")(function* (url: string) {
	const preview = yield* Deferred.make<void>();
	const previewed = yield* Deferred.make<void>();
	const attached = yield* Deferred.make<void>();
	const pending = yield* SubscriptionRef.make(false);
	return { attached, client: makeClient({ read: ReadPage }, { url, webSocketConstructor: layerWebSocketConstructor }), pending, preview, previewed };
});
