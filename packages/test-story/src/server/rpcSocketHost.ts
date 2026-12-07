import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import { Context, Effect, Latch, Layer, Queue, Ref } from "effect";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import type { Rpc, RpcGroup } from "effect/rpc";
import { RpcSerialization, RpcServer } from "effect/rpc";
import { trackedSockets } from "#server/adapters/trackedSockets.ts";

export const rpcSocketHost = Effect.fnUntraced(function* <TRpcs extends Rpc.Any, E, R>(
	group: RpcGroup.RpcGroup<TRpcs>,
	handlers: Layer.Layer<Rpc.ToHandler<TRpcs> | Rpc.Middleware<TRpcs>, E, R>,
) {
	const sockets = trackedSockets();
	const accepting = yield* Latch.make(true);
	const refusing = yield* Ref.make(false);
	const count = yield* Ref.make(0);
	const arrived = yield* Queue.unbounded<void>();
	const held = yield* Queue.unbounded<void>();
	const accept = Ref.set(refusing, false).pipe(Effect.andThen(accepting.open), Effect.asVoid);
	const gate = HttpRouter.middleware((request) =>
		Effect.gen(function* () {
			yield* Ref.update(count, (handshakes) => handshakes + 1);
			yield* Queue.offer(arrived, undefined);
			if (yield* Ref.get(refusing)) {
				return HttpServerResponse.empty({ status: HttpStatus.fromLiteral("ServiceUnavailable") });
			}
			if (!accepting.isOpen()) {
				yield* Queue.offer(held, undefined);
				yield* accepting.await;
			}
			return yield* request;
		}),
	);
	const routes = RpcServer.layerHttp({ group, path: "/rpc", protocol: "websocket" }).pipe(
		Layer.provide([handlers, RpcSerialization.layerNdjson, gate.layer]),
	);
	const context = yield* Layer.build(
		HttpRouter.serve(routes, { disableLogger: true }).pipe(
			Layer.provideMerge(NodeHttpServer.layer(() => sockets.server, { host: "127.0.0.1", port: 0 })),
		),
	);
	yield* Effect.addFinalizer(() => Effect.sync(sockets.destroy));
	return {
		accept,
		drop: Effect.sync(sockets.destroy),
		handshakes: Ref.get(count),
		held: Queue.take(held),
		hold: Ref.set(refusing, false).pipe(Effect.andThen(accepting.close), Effect.asVoid),
		nextHandshake: Queue.take(arrived),
		pause: Effect.sync(sockets.pause),
		refuse: accept.pipe(Effect.andThen(Ref.set(refusing, true))),
		url: `${HttpServer.formatAddress(Context.get(context, HttpServer.HttpServer).address)}/rpc`,
	};
});
