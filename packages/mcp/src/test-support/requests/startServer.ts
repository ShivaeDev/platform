import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { type Audience, mcpRoutes } from "#routes.ts";

const sessions = Layer.succeed(SessionPolicy, {
	origin: () => true,
	provider: {
		// Signed-in callers are preconditions; OAuth is exercised by the OAuth stories.
		get: (headers) => {
			const name = headers["x-story-caller"];
			return Effect.succeed(
				name === undefined ? Option.none() : Option.some({ user: { email: `${name}@mcp.test`, emailVerified: true, id: name, name, role: "user" } }),
			);
		},
	},
});

export function endpointRoutes<E, R>(path: string, audiences: readonly Audience<E, R>[]) {
	return mcpRoutes({ audiences, name: "Request story", path: `/${path}`, resourceMetadataUrl: "https://mcp.story.test/resource", version: "1" });
}

export const serveRoutes = Effect.fnUntraced(function* <E, R>(routes: Layer.Layer<never, E, R>) {
	const context = yield* Layer.build(
		HttpRouter.serve(routes.pipe(HttpRouter.provideRequest(sessions)), { disableLogger: true }).pipe(
			Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
		),
	);
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provide(context));
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("Expected a TCP server");
	}
	return `http://127.0.0.1:${address.port}`;
});

// Every endpoint shares one host and so one memo map, where a memoized MCP registry would leak tools between them.
export function startServer<E, R>(endpoints: Readonly<Record<string, readonly Audience<E, R>[]>>) {
	return serveRoutes(Layer.mergeAll(Layer.empty, ...Object.entries(endpoints).map(([path, audiences]) => endpointRoutes(path, audiences))));
}
