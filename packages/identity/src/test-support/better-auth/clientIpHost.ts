import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { ConfigProvider, Effect, Layer, Option } from "effect";
import { Headers, HttpRouter, HttpServer, HttpServerRequest } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import type { ClientAddressOptions } from "@shivaedev/http/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";
import { recorder } from "#test/rpc/harness.ts";

export const clientIpHost = Effect.fn("ClientIpStory.clientIpHost")(function* (client: ClientAddressOptions) {
	const recorded = yield* recorder;
	const pool = yield* betterAuthDatabase();
	const options = {
		database: pool,
		emailAndPassword: { autoSignIn: false, enabled: true },
		logger: { disabled: true },
		rateLimit: { customRules: { "/sign-in/email": { max: 2, window: 60 } }, storage: "database" },
	} satisfies BetterAuthOptions;
	yield* Effect.promise(async () => (await getMigrations(options)).runMigrations());
	const context = yield* Effect.gen(function* () {
		const mounted = yield* betterAuthMount({ options });
		return yield* Layer.build(
			// The host's one client-address policy, as appHost provides it to its routes.
			HttpRouter.serve(Layer.mergeAll(mounted.routes, storyPeer, hostRequestLimit), {
				middleware: (app) => Effect.provideService(app, HostClientAddress, client),
			}).pipe(Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })), Layer.provide(recorded.layer)),
		);
	}).pipe(
		Effect.provide(
			ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": "client-ip-story-secret-with-at-least-32-characters" } })),
		),
	);
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("The client IP story needs a TCP listener");
	}
	return { baseUrl: `http://127.0.0.1:${server.address.port}`, pool, spans: recorded.spans };
});

export const STORY_PEER_HEADER = "x-story-peer";

// A second client address needs no second loopback address, which macOS lacks without an alias.
const storyPeer = HttpRouter.middleware(
	(effect) =>
		Effect.flatMap(HttpServerRequest.HttpServerRequest, (request) => {
			const peer = request.headers[STORY_PEER_HEADER];
			return peer === undefined
				? effect
				: Effect.provideService(
						effect,
						HttpServerRequest.HttpServerRequest,
						request.modify({ headers: Headers.remove(request.headers, STORY_PEER_HEADER), remoteAddress: Option.some(peer) }),
					);
		}),
	{ global: true },
);
