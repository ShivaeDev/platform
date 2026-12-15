import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { Deferred, Effect, Layer } from "effect";
import { HttpRouter, HttpServer, type HttpServerRequest, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { appleAnswer } from "#test/release/appleAnswer.ts";
import { googleLogin, playAnswer, type StoreRequest } from "#test/release/playAnswers.ts";
import { nameOf, toolAnswer } from "#test/release/toolAnswers.ts";
import type { ToolCall, World } from "#test/release/World.ts";

// Keeps a call waiting for ever when the story says that it gets no answer, and tells the story that it was made.
const unlessSilent = Effect.fn("ReleaseStory.unlessSilent")(function* (world: World, name: string) {
	if (world.silent === name) {
		yield* Deferred.succeed(world.reached, name);
		yield* Effect.never;
	}
});

const tool = Effect.fn("ReleaseStory.tool")(function* (world: World, request: HttpServerRequest.HttpServerRequest) {
	const call: ToolCall = JSON.parse(yield* request.text);
	world.calls.push(call);
	yield* unlessSilent(world, nameOf(call));
	return yield* HttpServerResponse.json(yield* toolAnswer(world, call));
});

function answerOf(world: World, request: StoreRequest) {
	switch (request.url.hostname) {
		case "androidpublisher.googleapis.com":
			return playAnswer(world, request);
		case "api.appstoreconnect.apple.com":
			return appleAnswer(world, request);
		case "oauth2.googleapis.com":
			return googleLogin(request);
		case "notes.acme.app":
			return typeof world.feed === "number" ? { body: { message: "Not found" }, status: world.feed } : { body: world.feed, status: 200 };
		default:
			return { body: { message: `The story knows no ${request.url.hostname}` }, status: 599 };
	}
}

const store = Effect.fn("ReleaseStory.store")(function* (world: World, request: HttpServerRequest.HttpServerRequest) {
	const url = new URL(request.url.replace(/^\/store\//u, "https://"));
	const action = `${request.method} ${/[^/:]+$/u.exec(url.pathname)?.[0] ?? ""}`;
	const body = new Uint8Array(yield* request.arrayBuffer);
	world.requests.push(action);
	const broken = world.broken.get(action);
	const answer =
		typeof broken === "number"
			? { body: { error: { code: broken, message: "The service is currently unavailable." } }, status: broken }
			: answerOf(world, { authorization: request.headers.authorization ?? "", body, method: request.method, url });
	yield* unlessSilent(world, action);
	return answer.body === undefined
		? HttpServerResponse.empty({ status: answer.status })
		: yield* HttpServerResponse.json(answer.body, { status: answer.status });
});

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
