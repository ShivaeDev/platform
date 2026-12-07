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

// Every endpoint shares one host and so one memo map, where a memoized MCP registry would leak tools between them.
export const startServer = Effect.fnUntraced(function* <E, R>(endpoints: Readonly<Record<string, readonly Audience<E, R>[]>>) {
	const routes = Object.entries(endpoints).map(([name, audiences]) =>
		mcpRoutes({
			audiences,
			name: "Request story",
			path: `/${name}`,
			resourceMetadataUrl: "https://mcp.story.test/resource",
			version: "1",
		}),
	);
	const context = yield* Layer.build(
		HttpRouter.serve(Layer.mergeAll(Layer.empty, ...routes).pipe(HttpRouter.provideRequest(sessions)), { disableLogger: true }).pipe(
			Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
		),
	);
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provide(context));
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("Expected a TCP server");
	}
	return `http://127.0.0.1:${address.port}`;
});
