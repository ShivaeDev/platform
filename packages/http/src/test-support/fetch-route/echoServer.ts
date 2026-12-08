import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { ByteSize, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { fetchRoute } from "#server/fetchRoute.ts";
import { HostClientAddress } from "#server/HostClientAddress.ts";

export interface FetchRouteState {
	readonly calls: string[];
	limit: number | undefined;
	trustedProxy: string | undefined;
	upstreamUrl: string;
	url: string;
}

const FORWARDING = ["forwarded", "x-forwarded-for", "x-real-ip"];

function routes(state: FetchRouteState) {
	const echo = HttpRouter.add(
		"*",
		"/echo",
		fetchRoute((request, client) =>
			Effect.promise(async () => {
				const body = await request.text();
				state.calls.push(body);
				const forwarded = Object.fromEntries(FORWARDING.flatMap((name) => (request.headers.has(name) ? [[name, request.headers.get(name)]] : [])));
				return Response.json({ body, client, forwarded, method: request.method });
			}),
		),
	);
	const relay = HttpRouter.add(
		"GET",
		"/relay",
		fetchRoute((request) => Effect.promise(() => fetch(`${state.upstreamUrl}/answer`, { signal: request.signal }))),
	);
	return Layer.merge(echo, relay);
}

export const echoServer = Effect.fnUntraced(function* (state: FetchRouteState) {
	const { limit, trustedProxy } = state;
	const served = HttpRouter.serve(routes(state), {
		disableLogger: true,
		middleware: (app) =>
			app.pipe(
				limit === undefined ? (effect) => effect : Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(limit)),
				trustedProxy === undefined ? (effect) => effect : Effect.provideService(HostClientAddress, { trustedProxy }),
			),
	});
	const context = yield* Layer.build(served.pipe(Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }))));
	const server = yield* HttpServer.HttpServer.pipe(Effect.provide(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP server");
	}
	state.url = `http://${NetAddress.formatIp(server.address.address)}:${server.address.port}`;
});
