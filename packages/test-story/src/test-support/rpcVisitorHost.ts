import { createServer } from "node:http";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import { Context, Effect, Layer, PubSub, Schema, Stream } from "effect";
import { HttpRouter, HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as Cookies from "effect/http/Cookies";
import { Rpc, RpcGroup, RpcSerialization, RpcServer } from "effect/rpc";

const Caller = Schema.Struct({
	cookie: Schema.String,
	forwardedFor: Schema.String,
	forwardedHost: Schema.String,
	host: Schema.String,
	origin: Schema.String,
	scheme: Schema.String,
});

export const Visits = RpcGroup.make(Rpc.make("whoCalls", { success: Caller }), Rpc.make("changes", { stream: true, success: Schema.String }));

// Each listener hears "listening" once the host holds its subscription, so an announcement after that reaches it.
function handlers(announced: PubSub.PubSub<string>) {
	return Visits.toLayer({
		changes: () =>
			Stream.unwrap(
				Effect.map(PubSub.subscribe(announced), (listener) => Stream.concat(Stream.succeed("listening"), Stream.fromSubscription(listener))),
			),
		whoCalls: (_, { headers }) =>
			Effect.succeed({
				cookie: headers.cookie ?? "",
				forwardedFor: headers["x-forwarded-for"] ?? "",
				forwardedHost: headers["x-forwarded-host"] ?? "",
				host: headers.host ?? "",
				origin: headers.origin ?? "",
				scheme: headers["x-forwarded-proto"] ?? "",
			}),
	});
}

const cookies = HttpRouter.add(
	"POST",
	"/cookies",
	Effect.gen(function* () {
		const set = yield* Schema.decodeUnknownEffect(Schema.Array(Schema.String))(yield* (yield* HttpServerRequest.HttpServerRequest).json);
		return HttpServerResponse.empty().pipe(HttpServerResponse.replaceCookies(Cookies.fromSetCookie(set)));
	}).pipe(Effect.orDie),
);

function announce(announced: PubSub.PubSub<string>) {
	return HttpRouter.add(
		"POST",
		"/announce",
		Effect.gen(function* () {
			yield* PubSub.publish(announced, yield* (yield* HttpServerRequest.HttpServerRequest).text);
			return HttpServerResponse.empty();
		}).pipe(Effect.orDie),
	);
}

// A real Effect RPC server over WebSocket only, so a call reaches it only over the transport an application's live client uses.
export const rpcVisitorHost = Effect.fnUntraced(function* () {
	const announced = yield* PubSub.unbounded<string>();
	const routes = Layer.mergeAll(
		RpcServer.layerHttp({ group: Visits, path: "/rpc", protocol: "websocket" }).pipe(
			Layer.provide([handlers(announced), RpcSerialization.layerNdjson]),
		),
		announce(announced),
		cookies,
	);
	const context = yield* Layer.build(
		HttpRouter.serve(routes, { disableLogger: true }).pipe(Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }))),
	);
	return HttpServer.formatAddress(Context.get(context, HttpServer.HttpServer).address);
});
