import { Effect, Layer, Queue } from "effect";
import { RpcClient } from "effect/rpc";
import { clientRuntime } from "#test/clientRuntime.ts";

// The runtime of a page's client, which tells a story when the page has connected again.
export const watchedRuntime = Effect.gen(function* () {
	const runtime = yield* clientRuntime;
	const connections = yield* Queue.unbounded<void>();
	runtime.addGlobalLayer(
		Layer.succeed(RpcClient.ConnectionHooks, {
			onConnect: Effect.asVoid(Queue.offer(connections, undefined)),
			onDisconnect: Queue.clear(connections).pipe(Effect.asVoid),
		}),
	);
	return { reconnected: Queue.take(connections), runtime };
});
