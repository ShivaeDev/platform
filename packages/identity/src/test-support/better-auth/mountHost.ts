import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import type { BetterAuthOptions, BetterAuthRateLimitOptions } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { ByteSize, ConfigProvider, Effect, Layer } from "effect";
import { HttpIncomingMessage, HttpMiddleware, HttpRouter, HttpServer, type HttpServerRequest, type HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import type { ClientAddressOptions } from "@shivaedev/http/server/clientAddress.ts";
import { HostClientAddress } from "@shivaedev/http/server/HostClientAddress.ts";
import { type LogRecorder, logRecorder, type RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { PEER_IP_HEADER } from "#server/better-auth/clientIpHeaders.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import type { TrustedOriginsOptions } from "#server/trustedOrigins.ts";

export const FORWARDED_HEADERS = ["x-forwarded-for", "x-real-ip"] as const;

export const PROVIDER_SECRETS = ["provider-token", "database-password", "provider-cookie"] as const;

export interface ProviderView {
	readonly address: string | null;
	readonly forwardedHeaders: readonly string[];
}

export interface MountEngine {
	authDown: boolean;
	readonly authOptions: Pick<BetterAuthOptions, "baseURL">;
	readonly env: Record<string, string>;
	hostBodyLimit: number | undefined;
	hostClient: ClientAddressOptions;
	readonly logs: readonly RecordedLog[];
	nativeOrigins?: readonly string[];
	origin?: TrustedOriginsOptions;
	readonly providerLogs: Array<{ level: string; message: string }>;
	providerView?: ProviderView;
	readonly rateLimit: BetterAuthRateLimitOptions;
	readonly recorder: LogRecorder;
	reply?: Response;
	readonly urls: string[];
}

export const emptyMount = Effect.gen(function* () {
	const recorder = yield* logRecorder;
	const engine: MountEngine = {
		authDown: false,
		authOptions: {},
		env: { "BETTER_AUTH_SECRET": "mount-story-secret-with-at-least-32-characters" },
		hostBodyLimit: 1024 * 1024,
		hostClient: {},
		logs: recorder.logs,
		providerLogs: [],
		rateLimit: { max: 2, window: 60 },
		recorder,
		urls: [],
	};
	return engine;
});

function applicationProvider(engine: MountEngine) {
	return {
		id: "application-provider",
		onRequest: (request: Request) => {
			if (new URL(request.url).pathname !== "/api/auth/visitor") {
				return Promise.resolve();
			}
			if (engine.authDown) {
				throw Object.assign(new Error("Authentication provider is down: token=provider-token", { cause: new Error("password=database-password") }), {
					cookie: "session=provider-cookie",
				});
			}
			engine.providerView = {
				address: request.headers.get(PEER_IP_HEADER),
				forwardedHeaders: FORWARDED_HEADERS.filter((header) => request.headers.has(header)),
			};
			return Promise.resolve({ response: engine.reply ?? new Response(null, { status: 204 }) });
		},
	};
}

// What appHost provides to its routes: its default 1 MiB body limit, without which the mount refuses bodies, and its one client-address policy.
function hostServices<E, R>(
	app: Effect.Effect<HttpServerResponse.HttpServerResponse, E, R | HttpServerRequest.HttpServerRequest>,
	engine: MountEngine,
) {
	const limited =
		engine.hostBodyLimit === undefined ? app : Effect.provideService(app, HttpIncomingMessage.MaxBodySize, ByteSize.bytes(engine.hostBodyLimit));
	return Effect.provideService(limited, HostClientAddress, engine.hostClient);
}

export const startMountHost = Effect.fn("AuthMountStory.startMountHost")(function* (engine: MountEngine) {
	const auth = yield* betterAuthMount(
		{
			nativeOrigins: engine.nativeOrigins,
			options: {
				...engine.authOptions,
				advanced: { disableOriginCheck: false },
				// Mount routing, logging and rate limits need no PostgreSQL, so these stories stay fast.
				database: memoryAdapter({ account: [], session: [], user: [], verification: [] }),
				emailAndPassword: { autoSignIn: false, enabled: true },
				logger: { log: (level, message) => engine.providerLogs.push({ level, message }) },
				"onAPIError": { throw: true },
				plugins: [applicationProvider(engine)],
				rateLimit: engine.rateLimit,
			},
		},
		{ origin: engine.origin },
	).pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: engine.env }))));
	const context = yield* Layer.build(
		HttpRouter.serve(auth.routes, { disableLogger: true, middleware: (app) => HttpMiddleware.tracer(hostServices(app, engine)) }).pipe(
			Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
			Layer.provide(engine.recorder.layer),
		),
	);
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("The auth mount needs a TCP listener");
	}
	engine.urls.push(`http://127.0.0.1:${server.address.port}`);
});
