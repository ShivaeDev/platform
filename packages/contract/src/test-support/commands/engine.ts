import { Clock, Effect, type Fiber, Layer, Queue } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";
import { liveHost } from "@shivaedev/test-kits/contract/liveMemoryProtocol.ts";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import { rpcSocketHost } from "@shivaedev/test-story/server/rpcSocketHost.ts";
import { clientActivity } from "#clientActivity.ts";
import { makeClient } from "#makeClient.ts";
import { appResume, ResumeSource } from "#resume.ts";
import { SocketClock } from "#SocketClock.ts";
import { Counter } from "#test/commands/Counter.ts";
import { syntheticNative, syntheticWindow } from "#test/resumeSources.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

export const commandEngine = Effect.gen(function* () {
	const counter = { holdResponse: false, value: 0 };
	const executed = yield* Queue.unbounded<number>();
	const served = yield* liveHost(
		Counter,
		Counter.application.toLayer({
			"counter.add": ({ amount }) =>
				Effect.gen(function* () {
					counter.value += amount;
					yield* Queue.offer(executed, counter.value);
					if (counter.holdResponse) {
						yield* Effect.never;
					}
					return counter.value;
				}),
			"counter.value": () => Effect.succeed(counter.value),
		}),
		{ protocol: "websocket" },
	);
	const host = yield* rpcSocketHost(served.group, served.handlers);
	const runtime = yield* storyRuntime;
	runtime.addGlobalLayer(Layer.succeed(SocketClock, yield* Clock.Clock));
	// At the middle of Effect's random range each jittered reconnect waits exactly its base delay.
	runtime.addGlobalLayer(randomDraw(0.5));
	const events = yield* Queue.unbounded<string>();
	runtime.addGlobalLayer(
		Layer.succeed(RpcClient.ConnectionHooks, {
			onConnect: Queue.offer(events, "connected").pipe(Effect.asVoid),
			onDisconnect: Queue.offer(events, "disconnected").pipe(Effect.asVoid),
		}),
	);
	const browser = syntheticWindow();
	const native = syntheticNative();
	runtime.addGlobalLayer(Layer.succeed(ResumeSource, appResume({ native: native.source, window: browser.window })));
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	function connect(
		custom: boolean,
		protocol = RpcClient.layerProtocolSocket().pipe(
			Layer.provide(Socket.layerWebSocket(host.url.replace(/^http/u, "ws")).pipe(Layer.provide(Socket.layerWebSocketConstructorGlobal))),
			Layer.provide(RpcSerialization.layerNdjson),
		),
	) {
		const client = makeClient(
			{ counter: Counter },
			{
				...(custom ? { protocol } : {}),
				runtime,
				url: host.url,
			},
		);
		function run<A, E>(effect: Effect.Effect<A, E, Effect.Services<ReturnType<typeof client.api.counter.add.run>>>) {
			return AtomRegistry.getResult(registry, client.runtime.atom(effect).pipe(Atom.setIdleTTL(0)));
		}
		return { activity: clientActivity(client), client, protocol, run };
	}
	const state: { connection?: ReturnType<typeof connect>; command?: Fiber.Fiber<number, unknown> } = {};
	function connection() {
		if (state.connection === undefined) {
			throw new Error("Connect the client first");
		}
		return state.connection;
	}
	return { browser, connect, connection, counter, events, executed, host, native, registry, state };
});
