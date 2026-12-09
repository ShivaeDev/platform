import { Duration, Effect, Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { RpcClient, RpcClientError, type RpcMessage, RpcSerialization } from "effect/rpc";
import { TestClock } from "effect/testing";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { deployUpdate } from "#client/deployUpdate.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

// Every request fails as a lost connection does, so the only waits between subscriptions are the watch's own.
function refusingProtocol(state: { subscriptions: number }) {
	function send(_clientId: number, request: RpcMessage.FromClientEncoded) {
		if (request._tag !== "Request") {
			return Effect.void;
		}
		state.subscriptions += 1;
		return Effect.fail(
			new RpcClientError.RpcClientError({ reason: new RpcClientError.RpcClientDefect({ cause: null, message: "host unreachable" }) }),
		);
	}
	return Layer.effect(
		RpcClient.Protocol,
		Effect.gen(function* () {
			const { codecFor } = yield* RpcSerialization.RpcSerialization;
			return yield* RpcClient.Protocol.make(() => Effect.succeed({ codecFor, send, supportsAck: false, supportsTransferables: false }));
		}),
	).pipe(Layer.provide(RpcSerialization.layerNdjson));
}

export const watchRetries = storyKit({
	clock: "test",
	*create() {
		const runtime = yield* storyRuntime;
		const registry = yield* Effect.acquireRelease(
			Effect.sync(() => AtomRegistry.make()),
			(owned) => Effect.sync(() => owned.dispose()),
		);
		// Effect's random draw starts at the middle of its range, where a jittered retry waits exactly its base delay. The runtime reads the
		// draw when the tab first subscribes, after the traits.
		const state = { draw: 0.5, subscriptions: 0 };
		runtime.addGlobalLayer(Layer.suspend(() => randomDraw(state.draw)));
		const refusing = refusingProtocol(state);
		return { refusing, registry, runtime, state };
	},
	name: "deploy watch against an unreachable host",
	stages: ["randomness"],
	verbs: ({ refusing, registry, runtime, state }, story) => ({
		openTab: () =>
			Effect.sync(() => {
				story.tell("a loaded tab starts watching the host version while the host refuses every request");
				const update = deployUpdate({ loadedVersion: "build-a", protocol: refusing, reload: () => undefined, runtime });
				registry.mount(update.state);
			}),
		subscriptions: () => Effect.sync(() => state.subscriptions),
		waitsPass: (...waits: readonly Duration.Input[]) =>
			Effect.forEach(
				waits,
				(wait) => {
					story.tell(`a wait of ${Duration.format(Duration.fromInputUnsafe(wait))} passes`);
					return untilTimer(wait).pipe(Effect.andThen(TestClock.adjust(wait)));
				},
				{ discard: true },
			),
	}),
});

export const lowestDraw = watchRetries.trait("randomness", "Effect's random source draws its lowest value", (state) =>
	Effect.sync(() => {
		state.state.draw = 0;
	}),
);
