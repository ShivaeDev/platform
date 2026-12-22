import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServer, type HttpServerRequest, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { answerStore, answerTool } from "#test/release/answers.ts";
import type { World } from "#test/release/World.ts";

const tool = Effect.fn("ReleaseStory.tool")(function* (world: World, request: HttpServerRequest.HttpServerRequest) {
	return yield* HttpServerResponse.json(yield* answerTool(world, JSON.parse(yield* request.text)));
});

const store = Effect.fn("ReleaseStory.store")(function* (world: World, request: HttpServerRequest.HttpServerRequest) {
	const { body, status } = yield* answerStore(world, {
		authorization: request.headers.authorization ?? "",
		body: new Uint8Array(yield* request.arrayBuffer),
		method: request.method,
		url: new URL(request.url.replace(/^\/store\//u, "https://")),
	});
	return body === undefined ? HttpServerResponse.empty({ status }) : yield* HttpServerResponse.json(body, { status });
});

// Where the real programs of a release that a shell started reach the story, and the address of it.
export const serveWorld = Effect.fn("ReleaseStory.serveWorld")(function* (world: World) {
	const routes = HttpRouter.use((router) =>
		Effect.all([
			router.add("POST", "/tool", (request) => Effect.orDie(tool(world, request))),
			router.add("*", "/store/*", (request) => Effect.orDie(store(world, request))),
		]),
	);
	const context = yield* Layer.build(
		HttpRouter.serve(routes, { disableLogger: true }).pipe(Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }))),
	);
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provide(context));
	return NetAddress.isInetAddress(address) ? `http://127.0.0.1:${address.port}` : yield* Effect.die("Expected a TCP server");
});
