import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { Config, ConfigProvider, Effect, Layer, Option, Redacted } from "effect";
import { HttpRouter, HttpServer, HttpServerRequest } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { betterAuthSessions } from "@shivaedev/identity/server/adapters/betterAuthSessions.ts";
import { betterAuthDatabase } from "@shivaedev/identity/server/better-auth/adapters/database.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "#appHost.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";

export const clientIpHost = Effect.fn("ClientIpStory.clientIpHost")(function* (env: Record<string, string>, proxyPeer?: string) {
	const pool = yield* betterAuthDatabase();
	const options = {
		database: pool,
		emailAndPassword: { autoSignIn: false, enabled: true },
		logger: { disabled: true },
		rateLimit: { customRules: { "/sign-in/email": { max: 2, window: 60 } }, storage: "database" },
	} satisfies BetterAuthOptions;
	yield* Effect.promise(async () => {
		await (await getMigrations(options)).runMigrations();
	});
	const context = yield* Effect.gen(function* () {
		const mounted = yield* betterAuthMount(
			{ options },
			{ clientIp: "railway", secret: Config.succeed(Redacted.make("client-ip-story-secret-with-at-least-32-characters")) },
		).pipe(Effect.provide(memoryStore));
		return yield* Layer.build(
			appHost({
				config: { port: 0 },
				group: Ping,
				handlers: pingHandlers,
				routes: Layer.merge(mounted.routes, proxyPeer === undefined ? Layer.empty : railwayPeer(proxyPeer)),
				sessions: Layer.succeed(SessionPolicy, {
					origin: () => true,
					provider: betterAuthSessions((headers) => mounted.auth.api.getSession({ headers })),
				}),
			}),
		);
	}).pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env }))));
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("The client IP story host needs a TCP listener");
	}
	return { baseUrl: `http://127.0.0.1:${server.address.port}`, pool };
});

// The fixture supplies Railway's transport peer without requiring its network on the test machine.
function railwayPeer(peer: string) {
	return HttpRouter.middleware(
		(effect) =>
			Effect.flatMap(HttpServerRequest.HttpServerRequest, (request) =>
				Effect.provideService(effect, HttpServerRequest.HttpServerRequest, request.modify({ remoteAddress: Option.some(peer) })),
			),
		{ global: true },
	);
}
